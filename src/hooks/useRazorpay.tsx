import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

type PaymentType = "subscription_paid" | "subscription_reporter" | "subscription_reporter_monthly" | "subscription_channel" | "subscription_channel_monthly" | "ad_boost";

interface RazorpayOptions {
  payment_type: PaymentType;
  news_id?: string;
  onSuccess?: () => void;
  onFailure?: (error: string) => void;
}

declare global {
  interface Window {
    Razorpay: any;
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function useRazorpay() {
  const { user, profile, refreshProfile } = useAuth();
  const [processing, setProcessing] = useState(false);

  const initiatePayment = useCallback(
    async ({ payment_type, news_id, onSuccess, onFailure }: RazorpayOptions) => {
      if (!user || !profile) {
        toast.error("Please sign in first");
        return;
      }

      setProcessing(true);

      try {
        const loaded = await loadRazorpayScript();
        if (!loaded) {
          throw new Error("Failed to load Razorpay SDK");
        }

        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData?.session?.access_token;

        const { data, error } = await supabase.functions.invoke("create-razorpay-order", {
          body: { payment_type, news_id },
        });

        if (error) throw new Error(error.message || "Failed to create order");

        const options = {
          key: data.key_id,
          amount: data.amount,
          currency: data.currency,
          name: "MSS Newz",
          description:
            payment_type === "subscription_paid"
              ? "Supporter Subscription (₹560/year)"
              : payment_type === "subscription_reporter"
              ? "Reporter Registration (₹3000/year)"
              : "News Ad Boost (₹560)",
          order_id: data.order_id,
          prefill: {
            name: profile.full_name,
            email: profile.email || "",
            contact: profile.phone || "",
          },
          theme: { color: "#DC2626" },
          handler: async (response: any) => {
            try {
              const { data: verifyData, error: verifyError } = await supabase.functions.invoke(
                "verify-razorpay-payment",
                {
                  body: {
                    razorpay_order_id: response.razorpay_order_id,
                    razorpay_payment_id: response.razorpay_payment_id,
                    razorpay_signature: response.razorpay_signature,
                  },
                }
              );

              if (verifyError) throw new Error(verifyError.message);

              toast.success("Payment successful! 🎉");
              await refreshProfile();
              onSuccess?.();
            } catch (err: any) {
              toast.error(err.message || "Payment verification failed");
              onFailure?.(err.message);
            } finally {
              setProcessing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setProcessing(false);
              toast.info("Payment cancelled");
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on("payment.failed", (response: any) => {
          setProcessing(false);
          toast.error("Payment failed: " + (response.error?.description || "Unknown error"));
          onFailure?.(response.error?.description);
        });
        rzp.open();
      } catch (err: any) {
        setProcessing(false);
        toast.error(err.message || "Payment failed");
        onFailure?.(err.message);
      }
    },
    [user, profile, refreshProfile]
  );

  return { initiatePayment, processing };
}
