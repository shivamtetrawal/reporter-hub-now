import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, CheckCircle, XCircle, Video, Users, Clock,
  MapPin, Play, Gift, DollarSign, Megaphone
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ROLE_LABELS } from "@/lib/constants";

interface PendingNews {
  id: string;
  caption: string;
  category: string;
  city: string | null;
  state: string | null;
  video_url: string;
  thumbnail_url: string | null;
  created_at: string;
  with_ad: boolean | null;
  reporter: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
    category: string | null;
  };
}

interface DistrictReporter {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  category: string | null;
  approval_status: string | null;
  created_at: string;
  referral_code: string | null;
  total_earnings: number | null;
  pending_payout: number | null;
}

export default function BureauPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState("pending");
  const [pendingNews, setPendingNews] = useState<PendingNews[]>([]);
  const [reporters, setReporters] = useState<DistrictReporter[]>([]);
  const [adNews, setAdNews] = useState<PendingNews[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ pending: 0, approved: 0, reporters: 0, adBoostNews: 0, referralEarnings: 0 });

  const isBureau = profile && ["bureau", "admin"].includes(profile.role);

  const fetchPendingNews = async () => {
    if (!profile) return;
    setLoading(true);
    const district = profile.district;
    let query = supabase
      .from("news")
      .select(`
        id, caption, category, city, state, video_url, thumbnail_url, created_at, with_ad,
        reporter:profiles!news_reporter_id_fkey(id, full_name, username, avatar_url, category)
      `)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    // Bureau chiefs only see their district's news
    if (profile.role === "bureau" && district) {
      query = query.eq("city", district);
    }

    const { data } = await query;

    const formatted = (data || []).map(item => ({
      ...item,
      reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
    }));
    setPendingNews(formatted as any[]);

    const [pendingRes, approvedRes] = await Promise.all([
      supabase.from("news").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("status", "approved"),
    ]);
    setStats(prev => ({ ...prev, pending: pendingRes.count || 0, approved: approvedRes.count || 0 }));
    setLoading(false);
  };

  const fetchAdNews = async () => {
    if (!profile) return;
    const district = profile.district || profile.state;
    if (!district) return;
    const { data } = await supabase
      .from("news")
      .select(`
        id, caption, category, city, state, video_url, thumbnail_url, created_at, with_ad,
        reporter:profiles!news_reporter_id_fkey(id, full_name, username, avatar_url, category)
      `)
      .eq("with_ad", true)
      .order("created_at", { ascending: false });
    const formatted = (data || []).map(item => ({
      ...item,
      reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
    }));
    setAdNews(formatted as any[]);
    setStats(prev => ({ ...prev, adBoostNews: formatted.length }));
  };

  const fetchReporters = async () => {
    if (!profile) return;
    const district = profile.district || profile.state;
    if (!district) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, username, avatar_url, category, approval_status, created_at, referral_code, total_earnings, pending_payout")
      .eq("role", "reporter")
      .eq("district", district)
      .order("created_at", { ascending: false });
    setReporters(data || []);
    setStats(prev => ({ ...prev, reporters: data?.length || 0 }));
  };

  useEffect(() => {
    if (isBureau) {
      fetchPendingNews();
      fetchReporters();
      fetchAdNews();
    }
  }, [isBureau, profile?.id]);

  if (!isBureau) {
    return (
      <AppLayout headerTitle="Bureau Panel">
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Access denied. Bureau Chief only.</p>
          <Button className="mt-4" onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </AppLayout>
    );
  }

  const handleApprove = async (newsId: string) => {
    const { error } = await supabase.from("news")
      .update({ status: "approved" as any, bureau_approved: true, approved_by: profile!.id })
      .eq("id", newsId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("News approved!");
    setPendingNews(prev => prev.filter(n => n.id !== newsId));
  };

  const handleReject = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("News rejected");
    setPendingNews(prev => prev.filter(n => n.id !== newsId));
  };

  const approveReporter = async (reporterId: string) => {
    const { error } = await supabase.from("profiles").update({ approval_status: "approved" as any }).eq("id", reporterId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("Reporter approved!");
    fetchReporters();
  };

  return (
    <AppLayout headerTitle="Bureau Panel" showSearch={false}>
      <div className="p-4 pb-24">
        {/* Bureau Info */}
        <div className="flex items-center gap-3 mb-4 p-3 rounded-xl bg-muted/50">
          <div className="w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center">
            <MapPin className="w-5 h-5 text-purple-500" />
          </div>
          <div>
            <p className="text-sm font-medium">Bureau: {profile.district || profile.state}</p>
            <p className="text-xs text-muted-foreground">District Bureau Chief</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {[
            { label: "Pending", value: stats.pending, icon: Clock, color: "text-yellow-500" },
            { label: "Approved", value: stats.approved, icon: CheckCircle, color: "text-green-500" },
            { label: "Reporters", value: stats.reporters, icon: Users, color: "text-accent" },
          ].map(stat => (
            <Card key={stat.label} className="border-border">
              <CardContent className="p-3 text-center">
                <stat.icon className={cn("w-5 h-5 mx-auto mb-1", stat.color)} />
                <p className="text-lg font-bold font-headline">{stat.value}</p>
                <p className="text-[10px] text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4 mb-4">
            <TabsTrigger value="pending">
              <Video className="w-4 h-4 mr-1.5" />News
              {pendingNews.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px]">
                  {pendingNews.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="reporters">
              <Users className="w-4 h-4 mr-1.5" />Team
            </TabsTrigger>
            <TabsTrigger value="referrals">
              <Gift className="w-4 h-4 mr-1.5" />Referrals
            </TabsTrigger>
            <TabsTrigger value="adboost">
              <Megaphone className="w-4 h-4 mr-1.5" />Ads
            </TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            <AnimatePresence>
              {pendingNews.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">All caught up! No pending news.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {pendingNews.map((news) => (
                    <motion.div key={news.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -100 }}>
                      <Card className="border-border overflow-hidden">
                        <div className="relative aspect-video bg-muted">
                          <video src={news.video_url} poster={news.thumbnail_url || undefined} className="w-full h-full object-cover" muted playsInline preload="metadata" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <div className="w-12 h-12 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
                              <Play className="w-6 h-6 text-white ml-0.5" fill="white" />
                            </div>
                          </div>
                          {news.with_ad && (
                            <div className="absolute top-2 right-2 px-2 py-0.5 bg-yellow-500 text-black rounded text-[10px] font-bold">
                              AD BOOST ₹560
                            </div>
                          )}
                        </div>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={news.reporter?.avatar_url || undefined} />
                              <AvatarFallback className="text-xs bg-primary/10 text-primary">{news.reporter?.full_name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{news.reporter?.full_name}</p>
                              <p className="text-xs text-muted-foreground">@{news.reporter?.username}</p>
                            </div>
                            <span className="ml-auto text-xs text-muted-foreground capitalize">{news.category}</span>
                          </div>
                          <p className="text-sm font-medium mb-2">{news.caption}</p>
                          {news.with_ad && (
                            <p className="text-[10px] text-primary mb-2">💰 You earn ₹100 commission on this ad boost</p>
                          )}
                          <p className="text-xs text-muted-foreground mb-4">
                            {[news.city, news.state].filter(Boolean).join(", ")} • {new Date(news.created_at).toLocaleDateString()}
                          </p>
                          <div className="flex gap-2">
                            <Button onClick={() => handleApprove(news.id)} className="flex-1 bg-green-600 hover:bg-green-700 text-white" size="sm">
                              <CheckCircle className="w-4 h-4 mr-1.5" />Approve
                            </Button>
                            <Button onClick={() => handleReject(news.id)} variant="destructive" className="flex-1" size="sm">
                              <XCircle className="w-4 h-4 mr-1.5" />Reject
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>

          <TabsContent value="reporters">
            {reporters.length === 0 ? (
              <div className="text-center py-12">
                <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No reporters in your district yet.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {reporters.map((r) => (
                  <Card key={r.id} className="border-border">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-10 h-10">
                          <AvatarImage src={r.avatar_url || undefined} />
                          <AvatarFallback className="bg-primary/10 text-primary text-sm">{r.full_name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="text-sm font-medium">{r.full_name}</p>
                          <p className="text-xs text-muted-foreground">@{r.username} • {r.category || "General"}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={cn("text-xs font-medium capitalize",
                            r.approval_status === "approved" ? "text-green-500" : r.approval_status === "pending" ? "text-yellow-500" : "text-red-500"
                          )}>{r.approval_status}</span>
                          {r.approval_status === "pending" && (
                            <Button size="sm" className="h-7 bg-green-600 hover:bg-green-700" onClick={() => approveReporter(r.id)}>Approve</Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          {/* Referrals Tab */}
          <TabsContent value="referrals">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                <h3 className="font-headline text-lg mb-1 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-primary" /> District Referrals
                </h3>
                <p className="text-xs text-muted-foreground">
                  You earn ₹100 auto-commission when reporters in your district refer new reporters.
                  You earn ₹150 when a referred user becomes a Supporter.
                </p>
              </div>

              {reporters.filter(r => r.referral_code).map((r) => (
                <Card key={r.id} className="border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={r.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">{r.full_name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.full_name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{r.referral_code}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-primary">₹{r.total_earnings || 0}</p>
                        <p className="text-[10px] text-muted-foreground">earned</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {reporters.filter(r => r.referral_code).length === 0 && (
                <div className="text-center py-12">
                  <Gift className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No referral activity yet.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Ad Boost Tab */}
          <TabsContent value="adboost">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                <h3 className="font-headline text-lg mb-1 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-news-gold" /> Ad Boost News
                </h3>
                <p className="text-xs text-muted-foreground">
                  You earn ₹100 on each ad-boosted video (₹560) uploaded by your district reporters.
                  When you upload with ad boost, you also earn ₹100.
                </p>
              </div>

              {adNews.length === 0 ? (
                <div className="text-center py-12">
                  <Megaphone className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No ad-boosted news yet.</p>
                </div>
              ) : (
                adNews.map((news) => (
                  <Card key={news.id} className="border-border">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={news.reporter?.avatar_url || undefined} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">{news.reporter?.full_name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{news.caption}</p>
                          <p className="text-[10px] text-muted-foreground">@{news.reporter?.username} • {new Date(news.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-news-gold">₹560</p>
                          <p className="text-[10px] text-primary">+₹100</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}
