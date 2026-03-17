import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

    const { payment_type, news_id } = await req.json();

    // Determine amount based on payment type
    let amount: number;
    let description: string;
    switch (payment_type) {
      case "subscription_paid":
        amount = 56000; // ₹560 in paise
        description = "Supporter Subscription (₹560/year)";
        break;
      case "subscription_reporter":
        amount = 300000; // ₹3000 in paise
        description = "Reporter Registration (₹3000/year)";
        break;
      case "subscription_reporter_monthly":
        amount = 30000; // ₹300 in paise
        description = "Reporter Registration (₹300/month)";
        break;
      case "subscription_channel":
        amount = 100000; // ₹1000 in paise
        description = "Channel Registration (₹1000/year)";
        break;
      case "subscription_channel_monthly":
        amount = 10000; // ₹100 in paise
        description = "Channel Registration (₹100/month)";
        break;
      case "ad_boost":
        amount = 56000; // ₹560 in paise
        description = "News Ad Boost (₹560)";
        break;
      default:
        return new Response(JSON.stringify({ error: "Invalid payment type" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    const RAZORPAY_KEY_ID = Deno.env.get("RAZORPAY_KEY_ID")!;
    const RAZORPAY_KEY_SECRET = Deno.env.get("RAZORPAY_KEY_SECRET")!;

    // Create Razorpay order
    const razorpayRes = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Basic " + btoa(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`),
      },
      body: JSON.stringify({
        amount,
        currency: "INR",
        receipt: `${payment_type}_${userId.slice(0, 8)}_${Date.now()}`,
        notes: { user_id: userId, payment_type, news_id: news_id || "" },
      }),
    });

    if (!razorpayRes.ok) {
      const errText = await razorpayRes.text();
      console.error("Razorpay error:", errText);
      return new Response(JSON.stringify({ error: "Failed to create order" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const order = await razorpayRes.json();

    // Normalize payment_type for DB storage (strip _monthly suffix for DB enum)
    const dbPaymentType = payment_type.replace("_monthly", "").replace("_channel", "_paid");

    // Save payment record
    const serviceClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    await serviceClient.from("payments").insert({
      user_id: userId,
      amount: amount / 100,
      payment_type: dbPaymentType,
      razorpay_order_id: order.id,
      status: "created",
      metadata: { news_id: news_id || null, original_payment_type: payment_type, description },
    });

    return new Response(
      JSON.stringify({
        order_id: order.id,
        amount: order.amount,
        currency: order.currency,
        key_id: RAZORPAY_KEY_ID,
        description,
      }),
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
