import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Gift, Wallet, TrendingUp, Users, Copy, Check, ArrowLeft, Clock, CheckCircle, XCircle } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";

export default function ReferralDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [referrals, setReferrals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState({ total: 0, pending: 0, paid: 0, totalEarned: 0 });

  useEffect(() => {
    if (!user) return;
    fetchReferrals();
  }, [user]);

  const fetchReferrals = async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("referral_tracking")
      .select("*")
      .or(`referrer_id.eq.${user.id},bureau_id.eq.${user.id},state_bureau_id.eq.${user.id}`)
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      const userIds = new Set<string>();
      data.forEach((r: any) => {
        userIds.add(r.referrer_id);
        userIds.add(r.referred_user_id);
      });
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, username, avatar_url, role")
        .in("id", Array.from(userIds));
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      const enriched = data.map((r: any) => ({
        ...r,
        referrer: profileMap.get(r.referrer_id),
        referred: profileMap.get(r.referred_user_id),
      }));
      setReferrals(enriched);

      const myCommission = data.reduce((sum: number, r: any) => {
        if (r.referrer_id === user.id) return sum + Number(r.referrer_commission || 0);
        if (r.bureau_id === user.id) return sum + Number(r.bureau_commission || 0);
        if (r.state_bureau_id === user.id) return sum + Number(r.state_bureau_commission || 0);
        return sum;
      }, 0);

      setStats({
        total: data.length,
        pending: data.filter((r: any) => r.status === "pending").length,
        paid: data.filter((r: any) => r.status === "paid").length,
        totalEarned: myCommission,
      });
    }
    setLoading(false);
  };

  const handleCopy = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(profile.referral_code);
      setCopied(true);
      toast.success("Referral code copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!user || !profile) {
    return (
      <AppLayout headerTitle="Referrals">
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <p className="text-muted-foreground mb-4">Please sign in</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  const getMyCommission = (r: any) => {
    if (r.referrer_id === user.id) return r.referrer_commission;
    if (r.bureau_id === user.id) return r.bureau_commission;
    if (r.state_bureau_id === user.id) return r.state_bureau_commission;
    return 0;
  };

  return (
    <AppLayout headerTitle="Referral Dashboard" showSearch={false}>
      <div className="p-4 max-w-lg mx-auto pb-24">
        {/* Referral Code Card */}
        {profile.referral_code && (
          <Card className="mb-6 border-primary/20 bg-gradient-to-br from-primary/5 to-accent/5">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Gift className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm font-medium">Your Referral Code</p>
                  <p className="text-2xl font-bold font-mono text-primary tracking-wider">{profile.referral_code}</p>
                </div>
                <Button size="sm" variant="outline" className="ml-auto rounded-full" onClick={handleCopy}>
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Share this code with new users. Reporter referrals earn ₹50, Supporter referrals earn ₹150.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <Card>
            <CardContent className="p-4 text-center">
              <Users className="w-5 h-5 mx-auto mb-1 text-accent" />
              <p className="text-2xl font-bold">{stats.total}</p>
              <p className="text-[10px] text-muted-foreground">Total Referrals</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Wallet className="w-5 h-5 mx-auto mb-1 text-primary" />
              <p className="text-2xl font-bold">₹{stats.totalEarned}</p>
              <p className="text-[10px] text-muted-foreground">Total Earned</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <Clock className="w-5 h-5 mx-auto mb-1 text-yellow-500" />
              <p className="text-2xl font-bold">{stats.pending}</p>
              <p className="text-[10px] text-muted-foreground">Pending</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 text-center">
              <CheckCircle className="w-5 h-5 mx-auto mb-1 text-green-500" />
              <p className="text-2xl font-bold">{stats.paid}</p>
              <p className="text-[10px] text-muted-foreground">Paid Out</p>
            </CardContent>
          </Card>
        </div>

        {/* Commission Rates */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-primary" /> Commission Rates
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between p-2 rounded-lg bg-muted/50">
                <span>Reporter refers Reporter</span>
                <span className="font-bold text-primary">₹50</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-muted/50">
                <span>Bureau Chief refers Reporter</span>
                <span className="font-bold text-primary">₹150</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-muted/50">
                <span>State Bureau refers Reporter</span>
                <span className="font-bold text-primary">₹300</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-muted/50">
                <span>Any referral → Supporter</span>
                <span className="font-bold text-primary">₹150</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Referral History */}
        <h3 className="text-base font-bold mb-3">Referral History</h3>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => <div key={i} className="shimmer h-20 rounded-xl" />)}
          </div>
        ) : referrals.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Gift className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No referrals yet</p>
            <p className="text-xs mt-1">Share your code to start earning!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {referrals.map((r: any) => (
              <Card key={r.id} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <Avatar className="w-9 h-9">
                      <AvatarImage src={r.referred?.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary text-xs">
                        {r.referred?.full_name?.[0] || "?"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{r.referred?.full_name || "Unknown"}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {r.referral_type} • {formatDistanceToNow(new Date(r.created_at), { addSuffix: true })}
                      </p>
                    </div>
                    <div className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-medium",
                      r.status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                    )}>
                      {r.status}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-xs bg-muted/50 rounded-lg p-2">
                    <span className="text-muted-foreground">Your Commission</span>
                    <span className="font-bold text-primary">₹{getMyCommission(r)}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
