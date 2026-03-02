import { useState, useEffect } from "react";
import { ArrowLeft, Crown, CreditCard, Calendar, CheckCircle, Clock, Shield } from "lucide-react";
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
import { ROLE_LABELS } from "@/lib/constants";

interface PaymentRecord {
  id: string;
  amount: number;
  payment_type: string;
  status: string | null;
  created_at: string;
  razorpay_payment_id: string | null;
}

export default function SubscriptionManagement() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);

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

            {profile.role === "free" && (
              <Button
                className="w-full mt-4 bg-gradient-breaking text-white"
                onClick={() => initiatePayment({
                  payment_type: "subscription_paid",
                  onSuccess: () => toast.success("Welcome, Supporter! 🎉"),
                })}
                disabled={processing}
              >
                <Crown className="w-4 h-4 mr-2" />
                {processing ? "Processing..." : "Upgrade to Supporter (₹560/year)"}
              </Button>
            )}

            {isExpired && profile.role !== "free" && (
              <Button
                className="w-full mt-4 bg-gradient-breaking text-white"
                onClick={() => initiatePayment({
                  payment_type: profile.role === "reporter" ? "subscription_reporter" : "subscription_paid",
                  onSuccess: () => toast.success("Subscription renewed! 🎉"),
                })}
                disabled={processing}
              >
                {processing ? "Processing..." : "Renew Subscription"}
              </Button>
            )}
          </CardContent>
        </Card>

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
