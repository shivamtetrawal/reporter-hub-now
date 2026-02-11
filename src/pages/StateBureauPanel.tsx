import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield, CheckCircle, XCircle, Video, Users, Clock,
  MapPin, Play, UserPlus, Search, RefreshCw, Gift, DollarSign, Megaphone
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
  status: string | null;
  with_ad: boolean | null;
  reporter: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
    category: string | null;
    district: string | null;
  };
}

interface StateReporter {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  role: string;
  category: string | null;
  district: string | null;
  approval_status: string | null;
  created_at: string;
  referral_code: string | null;
  total_earnings: number | null;
  pending_payout: number | null;
}

export default function StateBureauPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState("pending");
  const [pendingNews, setPendingNews] = useState<PendingNews[]>([]);
  const [reporters, setReporters] = useState<StateReporter[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [newsFilter, setNewsFilter] = useState("pending");
  const [stats, setStats] = useState({
    pending: 0, approved: 0, rejected: 0,
    totalReporters: 0, bureauChiefs: 0, districts: 0,
    adBoostNews: 0, totalReferralEarnings: 0
  });

  const isStateBureau = profile && ["state_bureau", "admin"].includes(profile.role);
  const userState = profile?.state;

  const fetchNews = async () => {
    if (!profile || !userState) return;
    setLoading(true);
    let query = supabase
      .from("news")
      .select(`
        id, caption, category, city, state, video_url, thumbnail_url, created_at, status, with_ad,
        reporter:profiles!news_reporter_id_fkey(id, full_name, username, avatar_url, category, district)
      `)
      .eq("state", userState)
      .order("created_at", { ascending: false })
      .limit(100);

    if (newsFilter !== "all") {
      query = query.eq("status", newsFilter as any);
    }

    const { data } = await query;
    const formatted = (data || []).map(item => ({
      ...item,
      reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
    }));
    setPendingNews(formatted as any[]);
    setLoading(false);
  };

  const fetchReporters = async () => {
    if (!profile || !userState) return;
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, username, avatar_url, role, category, district, approval_status, created_at, referral_code, total_earnings, pending_payout")
      .eq("state", userState)
      .in("role", ["reporter", "bureau"] as any[])
      .order("created_at", { ascending: false });
    setReporters(data || []);
  };

  const fetchStats = async () => {
    if (!userState) return;
    const [pendingRes, approvedRes, rejectedRes, reportersRes, bureauRes, adBoostRes] = await Promise.all([
      supabase.from("news").select("id", { count: "exact", head: true }).eq("state", userState).eq("status", "pending"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("state", userState).eq("status", "approved"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("state", userState).eq("status", "rejected"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("state", userState).eq("role", "reporter"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("state", userState).eq("role", "bureau"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("state", userState).eq("with_ad", true),
    ]);

    const { data: districtData } = await supabase
      .from("profiles")
      .select("district")
      .eq("state", userState)
      .in("role", ["reporter", "bureau"] as any[]);
    const uniqueDistricts = new Set((districtData || []).map(d => d.district).filter(Boolean));

    setStats({
      pending: pendingRes.count || 0,
      approved: approvedRes.count || 0,
      rejected: rejectedRes.count || 0,
      totalReporters: reportersRes.count || 0,
      bureauChiefs: bureauRes.count || 0,
      districts: uniqueDistricts.size,
      adBoostNews: adBoostRes.count || 0,
      totalReferralEarnings: 0,
    });
  };

  useEffect(() => {
    if (isStateBureau) {
      fetchStats();
      fetchReporters();
    }
  }, [isStateBureau, profile?.id]);

  useEffect(() => {
    if (isStateBureau) fetchNews();
  }, [isStateBureau, newsFilter]);

  if (!isStateBureau) {
    return (
      <AppLayout headerTitle="State Bureau Panel">
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Access denied. State Bureau Chief only.</p>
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
    fetchNews();
    fetchStats();
  };

  const handleReject = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("News rejected");
    fetchNews();
    fetchStats();
  };

  const changeReporterRole = async (reporterId: string, newRole: string) => {
    if (!["reporter", "bureau"].includes(newRole)) {
      toast.error("You can only assign Reporter or Bureau Chief roles");
      return;
    }
    const { error } = await supabase.from("profiles").update({ role: newRole as any }).eq("id", reporterId);
    if (error) { toast.error("Failed to update role"); return; }
    toast.success(`Role updated to ${ROLE_LABELS[newRole] || newRole}`);
    fetchReporters();
    fetchStats();
  };

  const approveReporter = async (reporterId: string) => {
    const { error } = await supabase.from("profiles").update({ approval_status: "approved" as any }).eq("id", reporterId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("Reporter approved!");
    fetchReporters();
  };

  const filteredReporters = reporters.filter(r =>
    r.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (r.district || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <AppLayout headerTitle="State Bureau" showSearch={false}>
      <div className="p-4 pb-24 max-w-4xl mx-auto">
        {/* State Info Header */}
        <div className="flex items-center gap-3 mb-5 p-4 rounded-2xl bg-gradient-to-r from-primary/10 via-accent/5 to-primary/10 border border-primary/20">
          <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center">
            <Shield className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="font-headline text-xl text-foreground">{userState}</h2>
            <p className="text-xs text-muted-foreground">State Bureau Chief • All Districts</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-3 md:grid-cols-4 gap-2.5 mb-6">
          {[
            { label: "Pending", value: stats.pending, color: "text-yellow-500", bg: "bg-yellow-500/10" },
            { label: "Approved", value: stats.approved, color: "text-green-500", bg: "bg-green-500/10" },
            { label: "Reporters", value: stats.totalReporters, color: "text-accent", bg: "bg-accent/10" },
            { label: "Bureau Chiefs", value: stats.bureauChiefs, color: "text-primary", bg: "bg-primary/10" },
            { label: "Districts", value: stats.districts, color: "text-muted-foreground", bg: "bg-muted" },
            { label: "Ad Boost", value: stats.adBoostNews, color: "text-news-gold", bg: "bg-news-gold/10" },
          ].map(stat => (
            <Card key={stat.label} className="border-border">
              <CardContent className="p-3 text-center">
                <p className={cn("text-lg font-bold font-headline", stat.color)}>{stat.value}</p>
                <p className="text-[9px] text-muted-foreground">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-5 mb-4">
            <TabsTrigger value="pending" className="text-xs">
              <Video className="w-3.5 h-3.5 mr-1" />News
              {stats.pending > 0 && (
                <span className="ml-1 px-1.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[9px]">{stats.pending}</span>
              )}
            </TabsTrigger>
            <TabsTrigger value="reporters" className="text-xs">
              <Users className="w-3.5 h-3.5 mr-1" />Team
            </TabsTrigger>
            <TabsTrigger value="appoint" className="text-xs">
              <UserPlus className="w-3.5 h-3.5 mr-1" />Manage
            </TabsTrigger>
            <TabsTrigger value="referrals" className="text-xs">
              <Gift className="w-3.5 h-3.5 mr-1" />Referrals
            </TabsTrigger>
            <TabsTrigger value="adboost" className="text-xs">
              <Megaphone className="w-3.5 h-3.5 mr-1" />Ads
            </TabsTrigger>
          </TabsList>

          {/* News Tab */}
          <TabsContent value="pending">
            <div className="flex items-center gap-2 mb-4">
              <Select value={newsFilter} onValueChange={setNewsFilter}>
                <SelectTrigger className="w-28 h-8 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="h-8 w-8 ml-auto" onClick={fetchNews}>
                <RefreshCw className="w-3.5 h-3.5" />
              </Button>
            </div>

            <AnimatePresence>
              {pendingNews.length === 0 ? (
                <div className="text-center py-12">
                  <CheckCircle className="w-10 h-10 text-green-500 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No news found with this filter.</p>
                </div>
              ) : (
                <div className="space-y-3">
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
                          <div className="absolute top-2 right-2 flex gap-1">
                            {news.with_ad && (
                              <span className="px-2 py-0.5 bg-yellow-500 text-black rounded text-[10px] font-bold">AD ₹560</span>
                            )}
                            <span className={cn("px-2 py-0.5 rounded text-[10px] font-bold",
                              news.status === "approved" ? "bg-green-500 text-white" : news.status === "rejected" ? "bg-red-500 text-white" : "bg-yellow-500 text-black"
                            )}>
                              {(news.status || "pending").toUpperCase()}
                            </span>
                          </div>
                        </div>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={news.reporter?.avatar_url || undefined} />
                              <AvatarFallback className="text-xs bg-primary/10 text-primary">{news.reporter?.full_name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate">{news.reporter?.full_name}</p>
                              <p className="text-[10px] text-muted-foreground">@{news.reporter?.username} • {news.reporter?.district || "N/A"}</p>
                            </div>
                          </div>
                          <p className="text-sm font-medium mb-2 line-clamp-2">{news.caption}</p>
                          {news.with_ad && (
                            <p className="text-[10px] text-primary mb-2">💰 You earn ₹150 commission on this ad boost</p>
                          )}
                          <p className="text-xs text-muted-foreground mb-3">
                            {[news.city, news.state].filter(Boolean).join(", ")} • {new Date(news.created_at).toLocaleDateString()}
                          </p>
                          {news.status === "pending" && (
                            <div className="flex gap-2">
                              <Button onClick={() => handleApprove(news.id)} className="flex-1 bg-green-600 hover:bg-green-700 text-white" size="sm">
                                <CheckCircle className="w-4 h-4 mr-1.5" />Approve
                              </Button>
                              <Button onClick={() => handleReject(news.id)} variant="destructive" className="flex-1" size="sm">
                                <XCircle className="w-4 h-4 mr-1.5" />Reject
                              </Button>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              )}
            </AnimatePresence>
          </TabsContent>

          {/* Team Overview Tab */}
          <TabsContent value="reporters">
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search reporters, districts..." className="pl-10 h-9" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>

            <p className="text-xs text-muted-foreground mb-3">{filteredReporters.length} team members in {userState}</p>

            <div className="space-y-2.5">
              {filteredReporters.map(r => (
                <Card key={r.id} className="border-border">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={r.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-sm">{r.full_name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.full_name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          @{r.username} • {r.district || "N/A"} • {r.category || "General"}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium",
                          r.role === "bureau" ? "bg-purple-500/10 text-purple-500" : "bg-primary/10 text-primary"
                        )}>{ROLE_LABELS[r.role] || r.role}</span>
                        <span className="text-[9px] text-muted-foreground">₹{r.total_earnings || 0} earned</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {filteredReporters.length === 0 && (
                <div className="text-center py-12">
                  <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No team members found.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Manage/Appoint Tab */}
          <TabsContent value="appoint">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                <h3 className="font-headline text-lg mb-1">Manage Roles</h3>
                <p className="text-xs text-muted-foreground">Promote reporters to Bureau Chief or demote Bureau Chiefs back to Reporter for districts in {userState}.</p>
              </div>

              {reporters.map(r => (
                <Card key={r.id} className="border-border">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-10 h-10">
                        <AvatarImage src={r.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-sm">{r.full_name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{r.full_name}</p>
                        <p className="text-[10px] text-muted-foreground">@{r.username} • {r.district || "No District"}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Select value={r.role} onValueChange={(v) => changeReporterRole(r.id, v)}>
                          <SelectTrigger className="w-28 h-8 text-[11px]"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="reporter">Reporter</SelectItem>
                            <SelectItem value="bureau">Bureau Chief</SelectItem>
                          </SelectContent>
                        </Select>
                        {r.approval_status === "pending" && (
                          <Button size="sm" className="h-8 bg-green-600 hover:bg-green-700 text-xs" onClick={() => approveReporter(r.id)}>
                            Approve
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {reporters.length === 0 && (
                <div className="text-center py-12">
                  <UserPlus className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No reporters in {userState} yet.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Referrals Tab */}
          <TabsContent value="referrals">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                <h3 className="font-headline text-lg mb-1 flex items-center gap-2">
                  <Gift className="w-5 h-5 text-primary" /> State Referrals
                </h3>
                <p className="text-xs text-muted-foreground">
                  You earn ₹150 auto-commission on all reporter referrals in your state.
                  Direct referrals earn ₹300 per reporter. Supporter referrals earn ₹150.
                </p>
              </div>

              {reporters.filter(r => r.referral_code).map((r) => (
                <Card key={r.id} className="border-border">
                  <CardContent className="p-3">
                    <div className="flex items-center gap-3">
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={r.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs">{r.full_name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{r.full_name}</p>
                        <p className="text-[10px] text-muted-foreground font-mono">{r.referral_code} • {r.district || "N/A"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-primary">₹{r.total_earnings || 0}</p>
                        <p className="text-[10px] text-muted-foreground">pending: ₹{r.pending_payout || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Ad Boost Tab */}
          <TabsContent value="adboost">
            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50 border border-border mb-4">
                <h3 className="font-headline text-lg mb-1 flex items-center gap-2">
                  <Megaphone className="w-5 h-5 text-news-gold" /> State Ad Boost News
                </h3>
                <p className="text-xs text-muted-foreground">
                  You earn ₹150 on each ad-boosted video (₹560) uploaded by reporters in your state.
                  When you upload with ad boost, you earn ₹250. When Bureau Chiefs upload, you earn ₹150.
                </p>
                <div className="mt-2 p-2 rounded-lg bg-news-gold/10 border border-news-gold/20">
                  <p className="text-xs font-medium text-news-gold">{stats.adBoostNews} ad-boosted videos in {userState}</p>
                </div>
              </div>

              {pendingNews.filter(n => n.with_ad).length === 0 ? (
                <div className="text-center py-12">
                  <Megaphone className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">No ad-boosted news in current view.</p>
                </div>
              ) : (
                pendingNews.filter(n => n.with_ad).map((news) => (
                  <Card key={news.id} className="border-border">
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={news.reporter?.avatar_url || undefined} />
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">{news.reporter?.full_name?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{news.caption}</p>
                          <p className="text-[10px] text-muted-foreground">@{news.reporter?.username} • {news.reporter?.district} • {new Date(news.created_at).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-news-gold">₹560</p>
                          <p className="text-[10px] text-primary">+₹150</p>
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
