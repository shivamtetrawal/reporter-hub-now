import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Video, DollarSign, Search, CheckCircle, XCircle, Shield, UserPlus,
  Download, Clock, BarChart3, Bell, Send, Trash2, Ban, Eye, RefreshCw,
  TrendingUp, Activity, MessageSquare, Star, AlertTriangle, FileText, Heart,
  Gift, Megaphone, Wallet
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ROLE_LABELS } from "@/lib/constants";

interface UserProfile {
  id: string;
  full_name: string;
  username: string;
  email: string | null;
  role: string;
  state: string | null;
  district: string | null;
  category: string | null;
  avatar_url: string | null;
  approval_status: string | null;
  created_at: string;
  total_earnings: number | null;
  pending_payout: number | null;
  referral_code: string | null;
}

interface NewsItem {
  id: string;
  caption: string;
  category: string;
  status: string | null;
  created_at: string;
  views: number | null;
  likes: number | null;
  is_featured: boolean | null;
  with_ad: boolean | null;
  reporter: { full_name: string; username: string } | null;
}

interface Payment {
  id: string;
  amount: number;
  payment_type: string;
  status: string | null;
  created_at: string;
  user: { full_name: string; username: string } | null;
}

export default function AdminPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  const [activeTab, setActiveTab] = useState("overview");
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [usersLoading, setUsersLoading] = useState(true);
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [newsStatus, setNewsStatus] = useState("all");
  const [newsLoading, setNewsLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0, totalNews: 0, totalRevenue: 0, activeReporters: 0,
    pendingNews: 0, todaySignups: 0, totalViews: 0, freeUsers: 0, supporters: 0,
    bureauChiefs: 0, stateBureaus: 0, approvedNews: 0, rejectedNews: 0,
    totalLikes: 0, totalComments: 0, adBoostNews: 0, totalPendingPayouts: 0
  });

  // Broadcast notification
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastTarget, setBroadcastTarget] = useState("all");
  const [sending, setSending] = useState(false);

  const isAdmin = profile?.role === "admin";

  const fetchStats = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [usersRes, newsRes, paymentsRes, reportersRes, pendingRes, todayRes, freeRes, supportersRes, bureauRes, stateBureauRes, approvedRes, rejectedRes, likesRes, commentsRes, adBoostRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("news").select("id", { count: "exact", head: true }),
      supabase.from("payments").select("amount").eq("status", "completed"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "reporter"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", today.toISOString()),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "free"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "paid"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "bureau"),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "state_bureau"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("status", "approved"),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("status", "rejected"),
      supabase.from("news_likes").select("id", { count: "exact", head: true }),
      supabase.from("comments").select("id", { count: "exact", head: true }),
      supabase.from("news").select("id", { count: "exact", head: true }).eq("with_ad", true),
    ]);

    // Fetch pending payouts
    const { data: payoutData } = await supabase.from("profiles").select("pending_payout").gt("pending_payout", 0);
    const totalPending = (payoutData || []).reduce((sum, p) => sum + Number(p.pending_payout || 0), 0);

    setStats({
      totalUsers: usersRes.count || 0,
      totalNews: newsRes.count || 0,
      totalRevenue: paymentsRes.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0,
      activeReporters: reportersRes.count || 0,
      pendingNews: pendingRes.count || 0,
      todaySignups: todayRes.count || 0,
      totalViews: 0,
      freeUsers: freeRes.count || 0,
      supporters: supportersRes.count || 0,
      bureauChiefs: bureauRes.count || 0,
      stateBureaus: stateBureauRes.count || 0,
      approvedNews: approvedRes.count || 0,
      rejectedNews: rejectedRes.count || 0,
      totalLikes: likesRes.count || 0,
      totalComments: commentsRes.count || 0,
      adBoostNews: adBoostRes.count || 0,
      totalPendingPayouts: totalPending,
    });
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (roleFilter !== "all") query = query.eq("role", roleFilter as any);
    const { data } = await query;
    setUsers(data || []);
    setUsersLoading(false);
  };

  const fetchNews = async () => {
    setNewsLoading(true);
    let query = supabase
      .from("news")
      .select(`id, caption, category, status, created_at, views, likes, is_featured, with_ad,
        reporter:profiles!news_reporter_id_fkey(full_name, username)`)
      .order("created_at", { ascending: false })
      .limit(200);
    if (newsStatus !== "all") query = query.eq("status", newsStatus as any);
    const { data } = await query;
    const formatted = (data || []).map(item => ({
      ...item,
      reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
    }));
    setNewsList(formatted as any[]);
    setNewsLoading(false);
  };

  const fetchPayments = async () => {
    setPaymentsLoading(true);
    const { data } = await supabase
      .from("payments")
      .select(`id, amount, payment_type, status, created_at,
        user:profiles!payments_user_id_fkey(full_name, username)`)
      .order("created_at", { ascending: false })
      .limit(200);
    const formatted = (data || []).map(item => ({
      ...item,
      user: Array.isArray(item.user) ? item.user[0] : item.user,
    }));
    setPayments(formatted as any[]);
    setPaymentsLoading(false);
  };

  useEffect(() => {
    if (isAdmin) {
      fetchStats();
      fetchPayments();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, roleFilter]);

  useEffect(() => {
    if (isAdmin) fetchNews();
  }, [isAdmin, newsStatus]);

  if (!isAdmin) {
    return (
      <AppLayout headerTitle="Admin Panel">
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Access denied. Admin only.</p>
          <Button className="mt-4" onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </AppLayout>
    );
  }

  const updateUserRole = async (userId: string, newRole: string) => {
    const { error } = await supabase.from("profiles").update({ role: newRole as any }).eq("id", userId);
    if (error) { toast.error("Failed to update role"); return; }
    toast.success("Role updated");
    fetchUsers();
    fetchStats();
  };

  const approveNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("id", newsId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("News approved");
    fetchNews();
    fetchStats();
  };

  const rejectNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("News rejected");
    fetchNews();
    fetchStats();
  };

  const toggleFeatured = async (newsId: string, current: boolean) => {
    const { error } = await supabase.from("news").update({ is_featured: !current }).eq("id", newsId);
    if (error) { toast.error("Failed to update"); return; }
    toast.success(current ? "Removed from featured" : "Marked as featured");
    fetchNews();
  };

  const deleteNews = async (newsId: string) => {
    const { error } = await supabase.from("news").delete().eq("id", newsId);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("News deleted");
    fetchNews();
    fetchStats();
  };

  const banUser = async (userId: string) => {
    const { error } = await supabase.from("profiles").update({ approval_status: "rejected" as any }).eq("id", userId);
    if (error) { toast.error("Failed to ban user"); return; }
    toast.success("User banned");
    fetchUsers();
  };

  const markPayout = async (userId: string, amount: number) => {
    const { error } = await supabase.from("profiles").update({
      pending_payout: 0,
      total_earnings: (users.find(u => u.id === userId)?.total_earnings || 0),
    } as any).eq("id", userId);
    if (error) { toast.error("Failed to process payout"); return; }
    toast.success(`Payout of ₹${amount} marked as completed`);
    fetchUsers();
    fetchStats();
  };

  const sendBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) {
      toast.error("Please fill in both title and message");
      return;
    }
    setSending(true);
    try {
      let targetUsers: string[] = [];
      if (broadcastTarget === "all") {
        const { data } = await supabase.from("profiles").select("id");
        targetUsers = (data || []).map(u => u.id);
      } else {
        const { data } = await supabase.from("profiles").select("id").eq("role", broadcastTarget as any);
        targetUsers = (data || []).map(u => u.id);
      }

      const notifications = targetUsers.map(uid => ({
        user_id: uid,
        title: broadcastTitle,
        message: broadcastMessage,
        type: "broadcast",
      }));

      for (let i = 0; i < notifications.length; i += 100) {
        const batch = notifications.slice(i, i + 100);
        await supabase.from("notifications").insert(batch);
      }

      toast.success(`Broadcast sent to ${targetUsers.length} users`);
      setBroadcastTitle("");
      setBroadcastMessage("");
    } catch (error) {
      toast.error("Failed to send broadcast");
    } finally {
      setSending(false);
    }
  };

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      free: "bg-muted text-muted-foreground",
      paid: "bg-accent/10 text-accent",
      reporter: "bg-primary/10 text-primary",
      bureau: "bg-purple-500/10 text-purple-500",
      state_bureau: "bg-orange-500/10 text-orange-500",
      admin: "bg-yellow-500/10 text-yellow-500",
    };
    return colors[role] || colors.free;
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const csv = [headers.join(","), ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <AppLayout headerTitle="Admin Panel" showSearch={false}>
      <div className="p-4 pb-24 max-w-6xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-6 mb-4 h-10">
            <TabsTrigger value="overview" className="text-xs"><BarChart3 className="w-3.5 h-3.5 mr-1" />Overview</TabsTrigger>
            <TabsTrigger value="users" className="text-xs"><Users className="w-3.5 h-3.5 mr-1" />Users</TabsTrigger>
            <TabsTrigger value="news" className="text-xs"><Video className="w-3.5 h-3.5 mr-1" />Content</TabsTrigger>
            <TabsTrigger value="payments" className="text-xs"><DollarSign className="w-3.5 h-3.5 mr-1" />Payments</TabsTrigger>
            <TabsTrigger value="payouts" className="text-xs"><Wallet className="w-3.5 h-3.5 mr-1" />Payouts</TabsTrigger>
            <TabsTrigger value="broadcast" className="text-xs"><Send className="w-3.5 h-3.5 mr-1" />Broadcast</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
              {[
                { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-accent", bg: "bg-accent/10" },
                { label: "Total Content", value: stats.totalNews, icon: Video, color: "text-primary", bg: "bg-primary/10" },
                { label: "Revenue (₹)", value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-news-green", bg: "bg-news-green/10" },
                { label: "Reporters", value: stats.activeReporters, icon: UserPlus, color: "text-news-orange", bg: "bg-news-orange/10" },
                { label: "Bureau Chiefs", value: stats.bureauChiefs, icon: Shield, color: "text-news-purple", bg: "bg-news-purple/10" },
                { label: "State Bureaus", value: stats.stateBureaus, icon: Shield, color: "text-news-orange", bg: "bg-news-orange/10" },
                { label: "Pending Review", value: stats.pendingNews, icon: Clock, color: "text-news-gold", bg: "bg-news-gold/10" },
                { label: "Approved News", value: stats.approvedNews, icon: CheckCircle, color: "text-news-green", bg: "bg-news-green/10" },
                { label: "Rejected News", value: stats.rejectedNews, icon: XCircle, color: "text-destructive", bg: "bg-destructive/10" },
                { label: "Today Signups", value: stats.todaySignups, icon: TrendingUp, color: "text-news-blue", bg: "bg-news-blue/10" },
                { label: "Total Likes", value: stats.totalLikes, icon: Heart, color: "text-primary", bg: "bg-primary/10" },
                { label: "Total Comments", value: stats.totalComments, icon: MessageSquare, color: "text-accent", bg: "bg-accent/10" },
                { label: "Free Users", value: stats.freeUsers, icon: Users, color: "text-muted-foreground", bg: "bg-muted" },
                { label: "Supporters", value: stats.supporters, icon: CrownIcon, color: "text-news-purple", bg: "bg-news-purple/10" },
                { label: "Ad Boost News", value: stats.adBoostNews, icon: Megaphone, color: "text-news-gold", bg: "bg-news-gold/10" },
                { label: "Pending Payouts", value: `₹${stats.totalPendingPayouts.toLocaleString()}`, icon: Wallet, color: "text-news-orange", bg: "bg-news-orange/10" },
              ].map((stat) => (
                <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
                  <Card className="border-border">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", stat.bg, stat.color)}>
                          <stat.icon className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="text-xl font-bold font-headline">{stat.value}</p>
                          <p className="text-[10px] text-muted-foreground">{stat.label}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            {/* Quick Actions */}
            <h3 className="font-headline text-lg mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setActiveTab("news")}>
                <AlertTriangle className="w-5 h-5 text-news-gold" />
                <span className="text-xs">Review Pending ({stats.pendingNews})</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setActiveTab("payouts")}>
                <Wallet className="w-5 h-5 text-news-orange" />
                <span className="text-xs">Process Payouts (₹{stats.totalPendingPayouts})</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setActiveTab("broadcast")}>
                <Send className="w-5 h-5 text-accent" />
                <span className="text-xs">Send Broadcast</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => exportCSV(users, "all-users")}>
                <FileText className="w-5 h-5 text-news-green" />
                <span className="text-xs">Export All Data</span>
              </Button>
            </div>
          </TabsContent>

          {/* Users Tab */}
          <TabsContent value="users">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search users..." className="pl-10 h-9" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
              </div>
              <Select value={roleFilter} onValueChange={setRoleFilter}>
                <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="free">Free</SelectItem>
                  <SelectItem value="paid">Supporter</SelectItem>
                  <SelectItem value="reporter">Reporter</SelectItem>
                  <SelectItem value="bureau">Bureau</SelectItem>
                  <SelectItem value="state_bureau">State Bureau</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => exportCSV(users, "users")}>
                <Download className="w-4 h-4" />
              </Button>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchUsers}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mb-3">{filteredUsers.length} users found</p>

            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Role</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Location</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Earnings</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Referral</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => (
                    <TableRow key={u.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={u.avatar_url || undefined} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{u.full_name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium leading-tight">{u.full_name}</p>
                            <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium", roleBadge(u.role))}>{ROLE_LABELS[u.role] || u.role}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {u.district ? `${u.district}, ` : ""}{u.state || "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs">
                        <div>
                          <span className="font-medium">₹{u.total_earnings || 0}</span>
                          {(u.pending_payout || 0) > 0 && (
                            <span className="text-news-orange ml-1">(₹{u.pending_payout} pending)</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground font-mono">
                        {u.referral_code || "-"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Select value={u.role} onValueChange={(v) => updateUserRole(u.id, v)}>
                            <SelectTrigger className="w-24 h-7 text-[10px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="free">Free</SelectItem>
                              <SelectItem value="paid">Supporter</SelectItem>
                              <SelectItem value="reporter">Reporter</SelectItem>
                              <SelectItem value="bureau">Bureau</SelectItem>
                              <SelectItem value="state_bureau">State Bureau</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => banUser(u.id)}>
                            <Ban className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Content/News Tab */}
          <TabsContent value="news">
            <div className="flex items-center gap-2 mb-4">
              <Select value={newsStatus} onValueChange={setNewsStatus}>
                <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" className="h-9" onClick={() => exportCSV(newsList, "content")}>
                <Download className="w-3.5 h-3.5 mr-1.5" />Export
              </Button>
              <Button variant="outline" size="icon" className="h-9 w-9 ml-auto" onClick={fetchNews}>
                <RefreshCw className="w-4 h-4" />
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mb-3">{newsList.length} items</p>

            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">Content</TableHead>
                    <TableHead className="text-xs">Reporter</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Stats</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {newsList.map((n) => (
                    <TableRow key={n.id} className="hover:bg-muted/30">
                      <TableCell className="max-w-[200px]">
                        <p className="text-sm truncate font-medium">{n.caption}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] text-muted-foreground capitalize">{n.category}</span>
                          <span className="text-[10px] text-muted-foreground">•</span>
                          <span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                          {n.is_featured && <Star className="w-3 h-3 text-news-gold fill-news-gold" />}
                          {n.with_ad && <Megaphone className="w-3 h-3 text-news-gold" />}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">{n.reporter?.full_name || "Unknown"}</TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{n.views || 0}</span>
                          <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" />{n.likes || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          n.status === "approved" ? "bg-green-500/10 text-green-500" : n.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                        )}>{n.status}</span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-0.5">
                          {n.status === "pending" && (
                            <>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500 hover:text-green-600" onClick={() => approveNews(n.id)}>
                                <CheckCircle className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => rejectNews(n.id)}>
                                <XCircle className="w-4 h-4" />
                              </Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleFeatured(n.id, !!n.is_featured)}>
                            <Star className={cn("w-3.5 h-3.5", n.is_featured ? "text-news-gold fill-news-gold" : "text-muted-foreground")} />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteNews(n.id)}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="payments">
            <div className="flex justify-between mb-4">
              <div className="flex items-center gap-3">
                <Card className="border-border">
                  <CardContent className="p-3 flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-news-green" />
                    <div>
                      <p className="text-lg font-headline">₹{stats.totalRevenue.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">Total Revenue</p>
                    </div>
                  </CardContent>
                </Card>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => exportCSV(payments, "payments")}>
                  <Download className="w-3.5 h-3.5 mr-1.5" />Export CSV
                </Button>
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchPayments}>
                  <RefreshCw className="w-4 h-4" />
                </Button>
              </div>
            </div>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">No payments yet</TableCell>
                    </TableRow>
                  ) : payments.map((p) => (
                    <TableRow key={p.id} className="hover:bg-muted/30">
                      <TableCell className="text-sm font-medium">{p.user?.full_name || "Unknown"}</TableCell>
                      <TableCell className="text-[11px] capitalize">{p.payment_type.replace(/_/g, " ")}</TableCell>
                      <TableCell className="text-sm font-bold text-news-green">₹{Number(p.amount).toLocaleString()}</TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          p.status === "completed" ? "bg-green-500/10 text-green-500" : p.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                        )}>{p.status}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* Payouts Tab */}
          <TabsContent value="payouts">
            <div className="mb-4">
              <div className="grid grid-cols-2 gap-3 mb-4">
                <Card className="border-border">
                  <CardContent className="p-4 flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-news-orange/10 flex items-center justify-center">
                      <Wallet className="w-5 h-5 text-news-orange" />
                    </div>
                    <div>
                      <p className="text-xl font-headline">₹{stats.totalPendingPayouts.toLocaleString()}</p>
                      <p className="text-[10px] text-muted-foreground">Total Pending Payouts</p>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-border">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground mb-1">Payout Categories</p>
                    <div className="space-y-1 text-[10px]">
                      <p>• Referral Payouts (Reporter: ₹50-300, Bureau: ₹100-150, State: ₹150-300)</p>
                      <p>• Supporter Referrals: ₹150 to referrer</p>
                      <p>• Ad Boost Commissions: Bureau ₹100, State ₹150, Self ₹100-250</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <h3 className="font-headline text-lg mb-3">Pending Payouts</h3>
              <div className="rounded-xl border border-border overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead className="text-xs">User</TableHead>
                      <TableHead className="text-xs">Role</TableHead>
                      <TableHead className="text-xs">Location</TableHead>
                      <TableHead className="text-xs">Total Earned</TableHead>
                      <TableHead className="text-xs">Pending</TableHead>
                      <TableHead className="text-xs">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {users.filter(u => (u.pending_payout || 0) > 0).length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No pending payouts</TableCell>
                      </TableRow>
                    ) : users.filter(u => (u.pending_payout || 0) > 0).map((u) => (
                      <TableRow key={u.id} className="hover:bg-muted/30">
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="w-8 h-8">
                              <AvatarImage src={u.avatar_url || undefined} />
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{u.full_name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{u.full_name}</p>
                              <p className="text-[10px] text-muted-foreground">@{u.username}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium", roleBadge(u.role))}>{ROLE_LABELS[u.role] || u.role}</span>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {u.district ? `${u.district}, ` : ""}{u.state || "-"}
                        </TableCell>
                        <TableCell className="text-xs font-medium">₹{u.total_earnings || 0}</TableCell>
                        <TableCell className="text-sm font-bold text-news-orange">₹{u.pending_payout || 0}</TableCell>
                        <TableCell>
                          <Button size="sm" className="h-7 text-xs bg-news-green hover:bg-news-green/90" onClick={() => markPayout(u.id, u.pending_payout || 0)}>
                            Mark Paid
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          </TabsContent>

          {/* Broadcast Tab */}
          <TabsContent value="broadcast">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-border">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Send className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-headline text-xl">Broadcast Notification</h3>
                      <p className="text-sm text-muted-foreground">Send a notification to all or specific users</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Target Audience</label>
                      <Select value={broadcastTarget} onValueChange={setBroadcastTarget}>
                        <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Users ({stats.totalUsers})</SelectItem>
                          <SelectItem value="free">Free Users ({stats.freeUsers})</SelectItem>
                          <SelectItem value="paid">Supporters ({stats.supporters})</SelectItem>
                          <SelectItem value="reporter">Reporters ({stats.activeReporters})</SelectItem>
                          <SelectItem value="bureau">Bureau Chiefs ({stats.bureauChiefs})</SelectItem>
                          <SelectItem value="state_bureau">State Bureaus ({stats.stateBureaus})</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Title</label>
                      <Input
                        placeholder="Notification title..."
                        value={broadcastTitle}
                        onChange={(e) => setBroadcastTitle(e.target.value)}
                        className="h-10"
                      />
                    </div>

                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Message</label>
                      <Textarea
                        placeholder="Write your broadcast message..."
                        value={broadcastMessage}
                        onChange={(e) => setBroadcastMessage(e.target.value)}
                        rows={4}
                      />
                    </div>

                    <Button
                      className="w-full h-11"
                      onClick={sendBroadcast}
                      disabled={sending || !broadcastTitle.trim() || !broadcastMessage.trim()}
                    >
                      {sending ? (
                        <>Sending...</>
                      ) : (
                        <>
                          <Send className="w-4 h-4 mr-2" />
                          Send Broadcast to {broadcastTarget === "all" ? "All Users" : `${ROLE_LABELS[broadcastTarget] || broadcastTarget} users`}
                        </>
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </AppLayout>
  );
}

// Helper component for overview
function CrownIcon(props: any) {
  return (
    <svg {...props} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14" />
    </svg>
  );
}
