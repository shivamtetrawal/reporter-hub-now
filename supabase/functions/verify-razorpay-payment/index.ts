import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function verifySignature(
  orderId: string,
  paymentId: string,
  signature: string,
  secret: string
): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const data = encoder.encode(`${orderId}|${paymentId}`);
  const sig = await crypto.subtle.sign("HMAC", key, data);
  const expectedSig = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return expectedSig === signature;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = claimsData.claims.sub as string;

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await req.json();

    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET")!;

    const isValid = await verifySignature(
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      RAZORPAY_KEY_SECRET
    );

    if (!isValid) {
      return new Response(JSON.stringify({ error: "Invalid payment signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: payment, error: paymentErr } = await serviceClient
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpay_order_id)
      .eq("user_id", userId)
      .single();

    if (paymentErr || !payment) {
      return new Response(JSON.stringify({ error: "Payment not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Update payment status
    await serviceClient
      .from("payments")
      .update({ razorpay_payment_id, status: "paid" })
      .eq("id", payment.id);

    // Determine subscription period from metadata
    const originalPaymentType = (payment.metadata as any)?.original_payment_type || payment.payment_type;
    const isMonthly = originalPaymentType.includes("monthly");

    const expiresAt = new Date();
    if (isMonthly) {
      expiresAt.setMonth(expiresAt.getMonth() + 1);
    } else {
      expiresAt.setFullYear(expiresAt.getFullYear() + 1);
    }

    const subscriptionType = isMonthly ? "monthly" : "yearly";

    // Get user profile for referral processing
    const { data: userProfile } = await serviceClient
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();

    // Check if this is a channel subscription
    const isChannelSub = originalPaymentType.includes("channel");

    switch (payment.payment_type) {
      case "subscription_paid": {
        if (isChannelSub) {
          // Channel subscription
          await serviceClient
            .from("profiles")
            .update({
              role: "channel",
              monthly_sub_active: true,
              yearly_fee_paid: !isMonthly,
              subscription_expires_at: expiresAt.toISOString(),
              subscription_type: subscriptionType,
              approval_status: "approved",
            })
            .eq("id", userId);
        } else {
          // Supporter subscription
          await serviceClient
            .from("profiles")
            .update({
              role: "paid",
              monthly_sub_active: true,
              yearly_fee_paid: true,
              subscription_expires_at: expiresAt.toISOString(),
              subscription_type: subscriptionType,
              approval_status: "approved",
            })
            .eq("id", userId);
        }

        // Process supporter/channel referral
        if (userProfile?.referred_by) {
          const { data: referrer } = await serviceClient
            .from("profiles")
            .select("id, role")
            .eq("id", userProfile.referred_by)
            .single();

          if (referrer) {
            await serviceClient.rpc("increment_payout", { target_id: referrer.id, payout_amount: 150 });
            await serviceClient.from("referral_tracking").insert({
              referrer_id: referrer.id,
              referred_user_id: userId,
              referral_type: isChannelSub ? "channel_signup" : "supporter_signup",
              referrer_role: referrer.role,
              referrer_commission: 150,
              status: "pending",
            });
          }
        }
        break;
      }
      case "subscription_reporter": {
        await serviceClient
          .from("profiles")
          .update({
            yearly_fee_paid: !isMonthly,
            subscription_expires_at: expiresAt.toISOString(),
            subscription_type: subscriptionType,
          })
          .eq("id", userId);

        // Process reporter referral commissions
        if (userProfile?.referred_by) {
          const { data: referrer } = await serviceClient
            .from("profiles")
            .select("id, role, state, district")
            .eq("id", userProfile.referred_by)
            .single();

          if (referrer) {
            let referrerCommission = 0;
            let bureauCommission = 0;
            let bureauId: string | null = null;
            let stateBureauCommission = 0;
            let stateBureauId: string | null = null;

            if (referrer.role === "reporter") {
              referrerCommission = 50;
              if (userProfile.district) {
                const { data: bureau } = await serviceClient
                  .from("profiles")
                  .select("id")
                  .eq("role", "bureau")
                  .eq("district", userProfile.district)
                  .maybeSingle();
                if (bureau) { bureauCommission = 100; bureauId = bureau.id; }
              }
              if (userProfile.state) {
                const { data: stateBureau } = await serviceClient
                  .from("profiles")
                  .select("id")
                  .eq("role", "state_bureau")
                  .eq("state", userProfile.state)
                  .maybeSingle();
                if (stateBureau) { stateBureauCommission = 150; stateBureauId = stateBureau.id; }
              }
            } else if (referrer.role === "bureau") {
              referrerCommission = 150;
              if (userProfile.state) {
                const { data: stateBureau } = await serviceClient
                  .from("profiles")
                  .select("id")
                  .eq("role", "state_bureau")
                  .eq("state", userProfile.state)
                  .maybeSingle();
                if (stateBureau) { stateBureauCommission = 150; stateBureauId = stateBureau.id; }
              }
            } else if (referrer.role === "state_bureau") {
              referrerCommission = 300;
            }

            if (referrerCommission > 0) {
              await serviceClient.rpc("increment_payout", { target_id: referrer.id, payout_amount: referrerCommission });
            }
            if (bureauCommission > 0 && bureauId) {
              await serviceClient.rpc("increment_payout", { target_id: bureauId, payout_amount: bureauCommission });
            }
            if (stateBureauCommission > 0 && stateBureauId) {
              await serviceClient.rpc("increment_payout", { target_id: stateBureauId, payout_amount: stateBureauCommission });
            }

            await serviceClient.from("referral_tracking").insert({
              referrer_id: referrer.id,
              referred_user_id: userId,
              referral_type: "reporter_signup",
              referrer_role: referrer.role,
              referrer_commission: referrerCommission,
              bureau_commission: bureauCommission,
              bureau_id: bureauId,
              state_bureau_commission: stateBureauCommission,
              state_bureau_id: stateBureauId,
              status: "pending",
            });
          }
        }
        break;
      }
      case "ad_boost": {
        const newsId = (payment.metadata as any)?.news_id;
        if (newsId) {
          await serviceClient
            .from("news")
            .update({ ad_paid: true, with_ad: true, is_featured: true })
            .eq("id", newsId);
        }

        // Process ad boost commissions
        if (userProfile) {
          const role = userProfile.role;
          if (role === "reporter" || role === "bureau") {
            if (userProfile.district) {
              const { data: bureauChief } = await serviceClient
                .from("profiles")
                .select("id")
                .eq("role", "bureau")
                .eq("district", userProfile.district)
                .neq("id", userId)
                .maybeSingle();
              if (bureauChief) {
                await serviceClient.rpc("increment_payout", { target_id: bureauChief.id, payout_amount: 100 });
              }
            }
            if (userProfile.state) {
              const { data: stateBureau } = await serviceClient
                .from("profiles")
                .select("id")
                .eq("role", "state_bureau")
                .eq("state", userProfile.state)
                .maybeSingle();
              if (stateBureau) {
                await serviceClient.rpc("increment_payout", { target_id: stateBureau.id, payout_amount: 150 });
              }
            }
          } else if (role === "state_bureau") {
            await serviceClient.rpc("increment_payout", { target_id: userId, payout_amount: 250 });
          }
        }
        break;
      }
    }

    return new Response(
      JSON.stringify({ success: true, payment_type: payment.payment_type }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
