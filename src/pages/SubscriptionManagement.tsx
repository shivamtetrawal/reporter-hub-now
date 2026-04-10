import { useState, useEffect } from "react";
import { ArrowLeft, Crown, CreditCard, Calendar, CheckCircle, Clock, Shield, Newspaper, Tv, Zap, ArrowRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { ROLE_LABELS, SUBSCRIPTION_PRICES } from "@/lib/constants";

interface PaymentRecord {
  id: string;
  amount: number;
  payment_type: string;
  status: string | null;
  created_at: string;
  razorpay_payment_id: string | null;
}

type SubscriptionPeriod = "monthly" | "yearly";

const UPGRADE_PATHS: Record<string, { targets: { role: string; label: string; icon: any; desc: string; priceMonthly: number; priceYearly: number; paymentType: string; paymentTypeMonthly: string }[] }> = {
  free: {
    targets: [
      { role: "paid", label: "Supporter", icon: Crown, desc: "Ad-free experience, support journalism", priceMonthly: 560, priceYearly: 560, paymentType: "subscription_paid", paymentTypeMonthly: "subscription_paid" },
      { role: "reporter", label: "Reporter", icon: Newspaper, desc: "Upload news, earn from content", priceMonthly: SUBSCRIPTION_PRICES.reporter.monthly, priceYearly: SUBSCRIPTION_PRICES.reporter.yearly, paymentType: "subscription_reporter", paymentTypeMonthly: "subscription_reporter_monthly" },
      { role: "channel", label: "Channel", icon: Tv, desc: "Create your own channel", priceMonthly: SUBSCRIPTION_PRICES.channel.monthly, priceYearly: SUBSCRIPTION_PRICES.channel.yearly, paymentType: "subscription_channel", paymentTypeMonthly: "subscription_channel_monthly" },
    ],
  },
  paid: {
    targets: [
      { role: "reporter", label: "Reporter", icon: Newspaper, desc: "Upload news, earn from content", priceMonthly: SUBSCRIPTION_PRICES.reporter.monthly, priceYearly: SUBSCRIPTION_PRICES.reporter.yearly, paymentType: "subscription_reporter", paymentTypeMonthly: "subscription_reporter_monthly" },
      { role: "channel", label: "Channel", icon: Tv, desc: "Create your own channel", priceMonthly: SUBSCRIPTION_PRICES.channel.monthly, priceYearly: SUBSCRIPTION_PRICES.channel.yearly, paymentType: "subscription_channel", paymentTypeMonthly: "subscription_channel_monthly" },
    ],
  },
  reporter: {
    targets: [
      { role: "channel", label: "Channel", icon: Tv, desc: "Create your own channel", priceMonthly: SUBSCRIPTION_PRICES.channel.monthly, priceYearly: SUBSCRIPTION_PRICES.channel.yearly, paymentType: "subscription_channel", paymentTypeMonthly: "subscription_channel_monthly" },
    ],
  },
  channel: { targets: [] },
  bureau: { targets: [] },
  state_bureau: { targets: [] },
  admin: { targets: [] },
};

export default function SubscriptionManagement() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [upgradePeriod, setUpgradePeriod] = useState<SubscriptionPeriod>("yearly");

  useEffect(() => {
    if (!user) return;
    const fetchPayments = async () => {
      const { data } = await supabase
        .from("payments")
        .select("id, amount, payment_type, status, created_at, razorpay_payment_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setPayments(data || []);
      setLoading(false);
    };
    fetchPayments();
  }, [user]);

  if (!user || !profile) {
    return (
      <AppLayout headerTitle="Subscription" showSearch={false}>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <p className="text-muted-foreground mb-4">Please sign in</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  const isSubscribed = profile.role !== "free";
  const expiresAt = (profile as any).subscription_expires_at;
  const isExpired = expiresAt ? new Date(expiresAt) < new Date() : false;
  const upgradePaths = UPGRADE_PATHS[profile.role]?.targets || [];

  const handleUpgrade = (target: typeof upgradePaths[0]) => {
    const paymentType = upgradePeriod === "monthly" ? target.paymentTypeMonthly : target.paymentType;
    initiatePayment({
      payment_type: paymentType as any,
      onSuccess: () => {
        toast.success(`Upgraded to ${target.label}! 🎉`);
        window.location.reload();
      },
      onFailure: () => toast.error("Payment failed. Please try again."),
    });
  };

  return (
    <AppLayout headerTitle="Subscription" showSearch={false}>
      <div className="max-w-2xl mx-auto px-4 py-6 pb-24">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <h1 className="font-headline text-3xl text-foreground mb-6">Subscription & Payments</h1>

        {/* Current Plan */}
        <Card className="border-border mb-6">
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center",
                  profile.role === "free" ? "bg-muted" : "bg-primary/10"
                )}>
                  {profile.role === "free" ? (
                    <Shield className="w-6 h-6 text-muted-foreground" />
                  ) : (
                    <Crown className="w-6 h-6 text-primary" />
                  )}
                </div>
                <div>
                  <p className="font-headline text-xl">{ROLE_LABELS[profile.role] || "Free User"}</p>
                  <p className="text-xs text-muted-foreground">
                    {profile.role === "free" ? "With advertisements" : "Active subscription"}
                  </p>
                </div>
              </div>
              {isSubscribed && (
                <span className={cn("px-3 py-1 rounded-full text-xs font-medium",
                  isExpired ? "bg-destructive/10 text-destructive" : "bg-green-500/10 text-green-500"
                )}>
                  {isExpired ? "Expired" : "Active"}
                </span>
              )}
            </div>

            {expiresAt && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="w-4 h-4" />
                <span>
                  {isExpired ? "Expired on" : "Valid until"}: {new Date(expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </div>
            )}

            {isExpired && profile.role !== "free" && (
              <Button
                className="w-full mt-4 bg-gradient-breaking text-white"
                onClick={() => initiatePayment({
                  payment_type: profile.role === "reporter" ? "subscription_reporter" : "subscription_paid",
                  onSuccess: () => { toast.success("Subscription renewed! 🎉"); window.location.reload(); },
                })}
                disabled={processing}
              >
                {processing ? "Processing..." : "Renew Subscription"}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Upgrade Options */}
        {upgradePaths.length > 0 && (
          <div className="mb-6">
            <h2 className="font-headline text-xl text-foreground mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-primary" />
              Upgrade Your Plan
            </h2>

            {/* Billing toggle */}
            <div className="flex items-center justify-center gap-2 mb-4">
              <button
                onClick={() => setUpgradePeriod("monthly")}
                className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-all",
                  upgradePeriod === "monthly" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                Monthly
              </button>
              <button
                onClick={() => setUpgradePeriod("yearly")}
                className={cn("px-4 py-2 rounded-lg text-sm font-medium transition-all relative",
                  upgradePeriod === "yearly" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                )}
              >
                Yearly
                <span className="absolute -top-2 -right-2 text-[8px] bg-green-600 text-white px-1.5 py-0.5 rounded-full font-bold">Save</span>
              </button>
            </div>

            <div className="space-y-3">
              {upgradePaths.map((target) => {
                const Icon = target.icon;
                const price = upgradePeriod === "monthly" ? target.priceMonthly : target.priceYearly;
                const period = target.role === "paid" ? "/year" : upgradePeriod === "monthly" ? "/month" : "/year";
                return (
                  <Card key={target.role} className="border-border hover:border-primary/30 transition-all">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="w-6 h-6 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-base">{target.label}</p>
                          <p className="text-xs text-muted-foreground">{target.desc}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-lg font-bold text-primary">₹{price}</p>
                          <p className="text-[10px] text-muted-foreground">{period}</p>
                        </div>
                      </div>
                      <Button
                        className="w-full mt-3"
                        onClick={() => handleUpgrade(target)}
                        disabled={processing}
                      >
                        {processing ? "Processing..." : (
                          <span className="flex items-center gap-2">
                            Upgrade to {target.label} <ArrowRight className="w-4 h-4" />
                          </span>
                        )}
                      </Button>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment History */}
        <h2 className="font-headline text-xl text-foreground mb-4 flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-primary" />
          Payment History
        </h2>

        <div className="rounded-xl border border-border overflow-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-xs">Date</TableHead>
                <TableHead className="text-xs">Type</TableHead>
                <TableHead className="text-xs">Amount</TableHead>
                <TableHead className="text-xs">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-sm text-muted-foreground">Loading...</TableCell>
                </TableRow>
              ) : payments.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-sm text-muted-foreground">No payments yet</TableCell>
                </TableRow>
              ) : payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="text-xs">{new Date(p.created_at).toLocaleDateString("en-IN")}</TableCell>
                  <TableCell className="text-xs capitalize">{p.payment_type.replace(/_/g, " ")}</TableCell>
                  <TableCell className="text-sm font-bold text-green-500">₹{Number(p.amount).toLocaleString()}</TableCell>
                  <TableCell>
                    <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full inline-flex items-center gap-1",
                      p.status === "paid" || p.status === "completed" ? "bg-green-500/10 text-green-500" :
                      p.status === "created" ? "bg-yellow-500/10 text-yellow-500" :
                      "bg-destructive/10 text-destructive"
                    )}>
                      {p.status === "paid" || p.status === "completed" ? <CheckCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                      {p.status}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </AppLayout>
  );
}
