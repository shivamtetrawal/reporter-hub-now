import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Video, DollarSign, Search, CheckCircle, XCircle, Shield, UserPlus,
  Download, Clock, BarChart3, Bell, Send, Trash2, Ban, Eye, RefreshCw,
  TrendingUp, Activity, MessageSquare, Star, AlertTriangle, FileText, Heart,
  Gift, Megaphone, Wallet, ChevronLeft, Play, Calendar, MapPin, Phone,
  Mail, CreditCard, ExternalLink, Copy, X, ArrowLeft, Timer, Tv, Image,
  Settings, UserCheck, UserX, Database, Globe, Lock, Unlock, RotateCcw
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
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { ROLE_LABELS, NEWS_CATEGORIES } from "@/lib/constants";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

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
  employment_id: string | null;
  phone: string | null;
  aadhar_number: string | null;
  aadhar_front_url: string | null;
  aadhar_back_url: string | null;
  qualification: string | null;
  date_of_birth: string | null;
  yearly_fee_paid: boolean | null;
  subscription_expires_at: string | null;
  monthly_sub_active: boolean | null;
  referred_by: string | null;
  subscription_type: string | null;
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
  video_url: string;
  thumbnail_url: string | null;
  state: string | null;
  city: string | null;
  tags: string[] | null;
  reporter_id: string;
  reporter: { full_name: string; username: string; category: string | null; state: string | null; district: string | null } | null;
}

interface Payment {
  id: string;
  amount: number;
  payment_type: string;
  status: string | null;
  created_at: string;
  razorpay_payment_id: string | null;
  razorpay_order_id: string | null;
  user_id: string;
  user: { full_name: string; username: string } | null;
}

const CHART_COLORS = [
  "hsl(var(--primary))", "hsl(var(--accent))", "hsl(270, 70%, 50%)",
  "hsl(var(--news-orange))", "hsl(var(--news-gold))", "hsl(var(--news-green))"
];

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

// Sub-components for admin panel sections
function ChannelSubscribersSection({ users }: { users: UserProfile[] }) {
  const [channelSubs, setChannelSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const channels = users.filter(u => u.role === "channel");

  const fetchSubs = async (channelId: string) => {
    if (expanded === channelId) { setExpanded(null); return; }
    setLoading(true);
    const { data } = await supabase
      .from("channel_subscriptions")
      .select("subscriber_id, created_at")
      .eq("channel_id", channelId);
    if (data && data.length > 0) {
      const subIds = data.map(s => s.subscriber_id);
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", subIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setChannelSubs(data.map(s => ({ ...s, profile: profileMap.get(s.subscriber_id) })));
    } else {
      setChannelSubs([]);
    }
    setExpanded(channelId);
    setLoading(false);
  };

  if (channels.length === 0) return null;

  return (
    <Card className="border-border mt-4">
      <CardContent className="p-4">
        <h4 className="text-sm font-medium mb-3 flex items-center gap-2"><Users className="w-4 h-4 text-blue-500" /> Channel Subscribers Detail</h4>
        <div className="space-y-2">
          {channels.map(ch => (
            <div key={ch.id}>
              <div
                className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-muted/30 cursor-pointer"
                onClick={() => fetchSubs(ch.id)}
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={ch.avatar_url || undefined} />
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{ch.full_name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{ch.full_name}</p>
                  <p className="text-[10px] text-muted-foreground">@{ch.username}</p>
                </div>
                <span className="text-xs text-muted-foreground">{expanded === ch.id ? "▲" : "▼"}</span>
              </div>
              {expanded === ch.id && (
                <div className="ml-11 mt-1 mb-2 space-y-1">
                  {loading ? (
                    <p className="text-xs text-muted-foreground py-2">Loading...</p>
                  ) : channelSubs.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">No subscribers</p>
                  ) : (
                    <>
                      <p className="text-[10px] text-muted-foreground mb-1">{channelSubs.length} subscriber(s)</p>
                      {channelSubs.map((sub, i) => (
                        <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-muted/30 text-xs">
                          <Avatar className="w-5 h-5">
                            <AvatarFallback className="text-[8px]">{sub.profile?.full_name?.[0] || "?"}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{sub.profile?.full_name || "Unknown"}</span>
                          <span className="text-muted-foreground">@{sub.profile?.username || "?"}</span>
                          <span className="text-[10px] text-muted-foreground ml-auto">{new Date(sub.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ReporterFollowersSection({ users }: { users: UserProfile[] }) {
  const [followers, setFollowers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [followerCounts, setFollowerCounts] = useState<Map<string, number>>(new Map());

  const reporters = users.filter(u => ["reporter", "bureau", "state_bureau", "channel"].includes(u.role));

  useEffect(() => {
    // Fetch follower counts for all reporters
    const fetchCounts = async () => {
      if (reporters.length === 0) return;
      const ids = reporters.map(r => r.id);
      const { data } = await supabase
        .from("follows")
        .select("following_id")
        .in("following_id", ids);
      const counts = new Map<string, number>();
      (data || []).forEach(f => counts.set(f.following_id, (counts.get(f.following_id) || 0) + 1));
      setFollowerCounts(counts);
    };
    fetchCounts();
  }, [users]);

  const fetchFollowers = async (userId: string) => {
    if (expanded === userId) { setExpanded(null); return; }
    setLoading(true);
    const { data } = await supabase
      .from("follows")
      .select("follower_id, created_at")
      .eq("following_id", userId);
    if (data && data.length > 0) {
      const fIds = data.map(f => f.follower_id);
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", fIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setFollowers(data.map(f => ({ ...f, profile: profileMap.get(f.follower_id) })));
    } else {
      setFollowers([]);
    }
    setExpanded(userId);
    setLoading(false);
  };

  // Sort by follower count desc
  const sorted = [...reporters].sort((a, b) => (followerCounts.get(b.id) || 0) - (followerCounts.get(a.id) || 0));

  if (sorted.length === 0) return null;

  return (
    <Card className="border-border mt-4">
      <CardContent className="p-4">
        <h4 className="text-sm font-medium mb-3 flex items-center gap-2"><UserPlus className="w-4 h-4 text-accent" /> Reporter / Channel Followers Detail</h4>
        <div className="space-y-2 max-h-[400px] overflow-auto">
          {sorted.map(rep => (
            <div key={rep.id}>
              <div
                className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-muted/30 cursor-pointer"
                onClick={() => fetchFollowers(rep.id)}
              >
                <Avatar className="w-8 h-8">
                  <AvatarImage src={rep.avatar_url || undefined} />
                  <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{rep.full_name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{rep.full_name}</p>
                  <p className="text-[10px] text-muted-foreground">@{rep.username} • {ROLE_LABELS[rep.role] || rep.role}</p>
                </div>
                <span className="text-xs font-medium text-primary">{followerCounts.get(rep.id) || 0} followers</span>
                <span className="text-xs text-muted-foreground">{expanded === rep.id ? "▲" : "▼"}</span>
              </div>
              {expanded === rep.id && (
                <div className="ml-11 mt-1 mb-2 space-y-1">
                  {loading ? (
                    <p className="text-xs text-muted-foreground py-2">Loading...</p>
                  ) : followers.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-2">No followers</p>
                  ) : (
                    <>
                      <p className="text-[10px] text-muted-foreground mb-1">{followers.length} follower(s)</p>
                      {followers.map((f, i) => (
                        <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-muted/30 text-xs">
                          <Avatar className="w-5 h-5">
                            <AvatarFallback className="text-[8px]">{f.profile?.full_name?.[0] || "?"}</AvatarFallback>
                          </Avatar>
                          <span className="font-medium">{f.profile?.full_name || "Unknown"}</span>
                          <span className="text-muted-foreground">@{f.profile?.username || "?"}</span>
                          <span className={cn("px-1.5 py-0.5 rounded-full text-[10px]", 
                            f.profile?.role === "reporter" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>{ROLE_LABELS[f.profile?.role] || f.profile?.role || "?"}</span>
                          <span className="text-[10px] text-muted-foreground ml-auto">{new Date(f.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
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
  const [newsSearch, setNewsSearch] = useState("");
  const [newsLoading, setNewsLoading] = useState(true);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [paymentsLoading, setPaymentsLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0, totalNews: 0, totalRevenue: 0, activeReporters: 0,
    pendingNews: 0, todaySignups: 0, totalViews: 0, freeUsers: 0, supporters: 0,
    bureauChiefs: 0, stateBureaus: 0, approvedNews: 0, rejectedNews: 0,
    totalLikes: 0, totalComments: 0, adBoostNews: 0, totalPendingPayouts: 0,
    totalFollows: 0, totalChannels: 0, totalChannelPosts: 0, pendingChannelPosts: 0,
    totalChannelSubscriptions: 0
  });

  // Broadcast
  const [broadcastTitle, setBroadcastTitle] = useState("");
  const [broadcastMessage, setBroadcastMessage] = useState("");
  const [broadcastTarget, setBroadcastTarget] = useState("all");
  const [sending, setSending] = useState(false);
  const [broadcastHistory, setBroadcastHistory] = useState<any[]>([]);

  // Referral tracking
  const [referrals, setReferrals] = useState<any[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(true);

  // Top reporters
  const [topReporters, setTopReporters] = useState<{ name: string; likes: number; payout: number }[]>([]);

  // Detail modals
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [userDetailOpen, setUserDetailOpen] = useState(false);
  const [userNews, setUserNews] = useState<NewsItem[]>([]);
  const [userPayments, setUserPayments] = useState<Payment[]>([]);
  const [userReferrals, setUserReferrals] = useState<any[]>([]);
  const [userFollowers, setUserFollowers] = useState(0);
  const [userFollowing, setUserFollowing] = useState(0);
  const [userTotalTime, setUserTotalTime] = useState(0);
  const [referredByName, setReferredByName] = useState<string | null>(null);

  // News detail
  const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
  const [newsDetailOpen, setNewsDetailOpen] = useState(false);
  const [newsComments, setNewsComments] = useState<any[]>([]);

  // User activity data
  const [userActivityMap, setUserActivityMap] = useState<Map<string, number>>(new Map());

  // Channel posts
  const [channelPosts, setChannelPosts] = useState<any[]>([]);
  const [channelPostsLoading, setChannelPostsLoading] = useState(true);
  const [channelPostStatus, setChannelPostStatus] = useState("all");
  const [channelPostSearch, setChannelPostSearch] = useState("");
  const [selectedChannelPost, setSelectedChannelPost] = useState<any>(null);
  const [channelPostDetailOpen, setChannelPostDetailOpen] = useState(false);

  // Comments management
  const [allComments, setAllComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentSearch, setCommentSearch] = useState("");

  // System settings
  const [systemAction, setSystemAction] = useState("");

  // Manual payment/payout forms
  const [manualPaymentUserId, setManualPaymentUserId] = useState("");
  const [manualPaymentAmount, setManualPaymentAmount] = useState("");
  const [manualPaymentType, setManualPaymentType] = useState("subscription_paid");
  const [manualPayoutUserId, setManualPayoutUserId] = useState("");
  const [manualPayoutAmount, setManualPayoutAmount] = useState("");

  const isAdmin = profile?.role === "admin";

  // ----------- FETCHERS -----------
  const fetchStats = async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [usersRes, newsRes, paymentsRes, reportersRes, pendingRes, todayRes, freeRes, supportersRes, bureauRes, stateBureauRes, approvedRes, rejectedRes, likesRes, commentsRes, adBoostRes, followsRes, channelsRes, channelPostsRes, pendingChPostsRes, chSubsRes] = await Promise.all([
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
      supabase.from("follows").select("id", { count: "exact", head: true }),
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "channel" as any),
      supabase.from("channel_posts").select("id", { count: "exact", head: true }),
      supabase.from("channel_posts").select("id", { count: "exact", head: true }).eq("status", "pending" as any),
      supabase.from("channel_subscriptions").select("id", { count: "exact", head: true }),
    ]);

    const { data: payoutData } = await supabase.from("profiles").select("pending_payout").gt("pending_payout", 0);
    const totalPending = (payoutData || []).reduce((sum, p) => sum + Number(p.pending_payout || 0), 0);

    const { data: viewsData } = await supabase.from("news").select("views");
    const totalViews = (viewsData || []).reduce((sum, n) => sum + (n.views || 0), 0);

    setStats({
      totalUsers: usersRes.count || 0,
      totalNews: newsRes.count || 0,
      totalRevenue: paymentsRes.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0,
      activeReporters: reportersRes.count || 0,
      pendingNews: pendingRes.count || 0,
      todaySignups: todayRes.count || 0,
      totalViews,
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
      totalFollows: followsRes.count || 0,
      totalChannels: channelsRes.count || 0,
      totalChannelPosts: channelPostsRes.count || 0,
      pendingChannelPosts: pendingChPostsRes.count || 0,
      totalChannelSubscriptions: chSubsRes.count || 0,
    });
  };

  const fetchTopReporters = async () => {
    const { data } = await supabase
      .from("profiles")
      .select("full_name, total_earnings, pending_payout")
      .in("role", ["reporter", "bureau", "state_bureau"] as any[])
      .order("pending_payout", { ascending: false })
      .limit(10);
    setTopReporters(
      (data || []).map(r => ({
        name: r.full_name.length > 12 ? r.full_name.slice(0, 12) + "…" : r.full_name,
        likes: Number(r.total_earnings || 0),
        payout: Number(r.pending_payout || 0),
      }))
    );
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (roleFilter !== "all") query = query.eq("role", roleFilter as any);
    const { data } = await query;
    setUsers(data || []);
    setUsersLoading(false);
  };

  const fetchUserActivity = async () => {
    // Get aggregated activity per user (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const { data } = await supabase
      .from("user_activity")
      .select("user_id, session_start, session_end")
      .gte("session_start", thirtyDaysAgo.toISOString()) as any;

    const map = new Map<string, number>();
    (data || []).forEach((a: any) => {
      if (a.session_start && a.session_end) {
        const dur = Math.floor((new Date(a.session_end).getTime() - new Date(a.session_start).getTime()) / 1000);
        map.set(a.user_id, (map.get(a.user_id) || 0) + Math.max(0, dur));
      }
    });
    setUserActivityMap(map);
  };

  const fetchNews = async () => {
    setNewsLoading(true);
    let query = supabase
      .from("news")
      .select(`id, caption, category, status, created_at, views, likes, is_featured, with_ad, video_url, thumbnail_url, state, city, tags, reporter_id, reporter:profiles!news_reporter_id_fkey(full_name, username, category, state, district)`)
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
      .select(`id, amount, payment_type, status, created_at, razorpay_payment_id, razorpay_order_id, user_id,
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

  const fetchReferrals = async () => {
    setReferralsLoading(true);
    const { data } = await supabase
      .from("referral_tracking")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (data && data.length > 0) {
      const userIds = new Set<string>();
      data.forEach((r: any) => {
        userIds.add(r.referrer_id);
        userIds.add(r.referred_user_id);
        if (r.bureau_id) userIds.add(r.bureau_id);
        if (r.state_bureau_id) userIds.add(r.state_bureau_id);
      });

      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, username, role, referral_code")
        .in("id", Array.from(userIds));

      const profileMap = new Map((profiles || []).map(p => [p.id, p]));

      setReferrals(data.map((r: any) => ({
        ...r,
        referrer: profileMap.get(r.referrer_id),
        referred: profileMap.get(r.referred_user_id),
        bureau: r.bureau_id ? profileMap.get(r.bureau_id) : null,
        state_bureau: r.state_bureau_id ? profileMap.get(r.state_bureau_id) : null,
      })));
    } else {
      setReferrals([]);
    }
    setReferralsLoading(false);
  };

  const fetchBroadcastHistory = async () => {
    const { data } = await supabase
      .from("notifications")
      .select("id, title, message, created_at, type")
      .eq("type", "broadcast")
      .order("created_at", { ascending: false })
      .limit(100);

    const grouped: any[] = [];
    const seen = new Set<string>();
    (data || []).forEach((n: any) => {
      const key = n.title + "|" + n.created_at.slice(0, 16);
      if (!seen.has(key)) {
        seen.add(key);
        grouped.push({ ...n, count: (data || []).filter((d: any) => d.title === n.title && d.created_at.slice(0, 16) === n.created_at.slice(0, 16)).length });
      }
    });
    setBroadcastHistory(grouped);
  };

  // Fetch user detail
  const openUserDetail = async (user: UserProfile) => {
    setSelectedUser(user);
    setUserDetailOpen(true);
    setReferredByName(null);

    const [newsRes, payRes, refRes, followersRes, followingRes] = await Promise.all([
      supabase.from("news").select(`id, caption, category, status, created_at, views, likes, is_featured, with_ad, video_url, thumbnail_url, state, city, tags, reporter_id, reporter:profiles!news_reporter_id_fkey(full_name, username, category, state, district)`).eq("reporter_id", user.id).order("created_at", { ascending: false }),
      supabase.from("payments").select(`id, amount, payment_type, status, created_at, razorpay_payment_id, razorpay_order_id, user_id, user:profiles!payments_user_id_fkey(full_name, username)`).eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("referral_tracking").select("*").or(`referrer_id.eq.${user.id},referred_user_id.eq.${user.id}`).order("created_at", { ascending: false }),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", user.id),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
    ]);

    setUserNews((newsRes.data || []).map((item: any) => ({ ...item, reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter })));
    setUserPayments((payRes.data || []).map((item: any) => ({ ...item, user: Array.isArray(item.user) ? item.user[0] : item.user })));
    setUserReferrals(refRes.data || []);
    setUserFollowers(followersRes.count || 0);
    setUserFollowing(followingRes.count || 0);

    // Fetch user activity time
    const totalTime = userActivityMap.get(user.id) || 0;
    setUserTotalTime(totalTime);

    // Fetch referred_by name
    if (user.referred_by) {
      const { data: referrerProfile } = await supabase
        .from("profiles")
        .select("full_name, referral_code, username")
        .eq("id", user.referred_by)
        .single();
      if (referrerProfile) {
        setReferredByName(`${referrerProfile.full_name} (@${referrerProfile.username}) - Code: ${referrerProfile.referral_code || "N/A"}`);
      }
    }
  };

  // Fetch news detail
  const openNewsDetail = async (news: NewsItem) => {
    setSelectedNews(news);
    setNewsDetailOpen(true);
    const { data } = await supabase
      .from("comments")
      .select("id, content, created_at, user_id")
      .eq("news_id", news.id)
      .order("created_at", { ascending: false });

    if (data && data.length > 0) {
      const userIds = [...new Set(data.map(c => c.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", userIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setNewsComments(data.map(c => ({ ...c, user: profileMap.get(c.user_id) })));
    } else {
      setNewsComments([]);
    }
  };

  const fetchChannelPosts = async () => {
    setChannelPostsLoading(true);
    let query = supabase
      .from("channel_posts")
      .select(`id, channel_id, post_type, title, description, video_url, image_urls, content, thumbnail_url, views, likes, status, created_at, tags,
        channel:profiles!channel_posts_channel_id_fkey(full_name, username, avatar_url, state, district)`)
      .order("created_at", { ascending: false })
      .limit(200);
    if (channelPostStatus !== "all") query = query.eq("status", channelPostStatus as any);
    const { data } = await query;
    const formatted = (data || []).map(item => ({
      ...item,
      channel: Array.isArray(item.channel) ? item.channel[0] : item.channel,
    }));
    setChannelPosts(formatted);
    setChannelPostsLoading(false);
  };

  const fetchAllComments = async () => {
    setCommentsLoading(true);
    const { data } = await supabase
      .from("comments")
      .select(`id, content, created_at, user_id, news_id`)
      .order("created_at", { ascending: false })
      .limit(500);

    if (data && data.length > 0) {
      const userIds = [...new Set(data.map(c => c.user_id))];
      const newsIds = [...new Set(data.map(c => c.news_id))];
      const [usersRes, newsRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name, username, avatar_url").in("id", userIds),
        supabase.from("news").select("id, caption").in("id", newsIds),
      ]);
      const userMap = new Map((usersRes.data || []).map(u => [u.id, u]));
      const newsMap = new Map((newsRes.data || []).map(n => [n.id, n]));
      setAllComments(data.map(c => ({ ...c, user: userMap.get(c.user_id), news: newsMap.get(c.news_id) })));
    } else {
      setAllComments([]);
    }
    setCommentsLoading(false);
  };

  const deleteComment = async (commentId: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (error) { toast.error("Failed to delete comment"); return; }
    toast.success("Comment deleted");
    setAllComments(prev => prev.filter(c => c.id !== commentId));
  };

  const deleteUser = async (userId: string) => {
    await Promise.all([
      supabase.from("news_likes").delete().eq("user_id", userId),
      supabase.from("comments").delete().eq("user_id", userId),
      supabase.from("follows").delete().eq("follower_id", userId),
      supabase.from("follows").delete().eq("following_id", userId),
      supabase.from("notifications").delete().eq("user_id", userId),
      supabase.from("channel_post_likes").delete().eq("user_id", userId),
      supabase.from("channel_subscriptions").delete().eq("subscriber_id", userId),
    ]);
    const { error } = await supabase.from("profiles").delete().eq("id", userId);
    if (error) { toast.error("Cannot delete user: " + error.message); return; }
    toast.success("User removed from platform");
    fetchUsers(); fetchStats();
  };

  const approveUser = async (userId: string) => {
    const { error } = await supabase.from("profiles").update({ approval_status: "approved" as any }).eq("id", userId);
    if (error) { toast.error("Failed"); return; }
    toast.success("User approved"); fetchUsers();
  };

  const resetUserPayout = async (userId: string) => {
    const { error } = await supabase.from("profiles").update({ pending_payout: 0, total_earnings: 0 } as any).eq("id", userId);
    if (error) { toast.error("Failed"); return; }
    toast.success("Earnings reset"); fetchUsers(); fetchStats();
  };

  const bulkApproveAllPendingNews = async () => {
    const { error } = await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("status", "pending" as any);
    if (error) { toast.error("Failed"); return; }
    toast.success("All pending news approved"); fetchNews(); fetchStats();
  };

  const bulkApproveAllPendingChannelPosts = async () => {
    const { error } = await supabase.from("channel_posts").update({ status: "approved" as any, approved_by: profile?.id } as any).eq("status", "pending" as any);
    if (error) { toast.error("Failed"); return; }
    toast.success("All pending channel posts approved"); fetchChannelPosts(); fetchStats();
  };

  const approveChannelPost = async (postId: string) => {
    const { error } = await supabase.from("channel_posts").update({ status: "approved" as any, approved_by: profile?.id } as any).eq("id", postId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("Channel post approved"); fetchChannelPosts(); fetchStats();
  };

  const rejectChannelPost = async (postId: string) => {
    const { error } = await supabase.from("channel_posts").update({ status: "rejected" as any } as any).eq("id", postId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("Channel post rejected"); fetchChannelPosts(); fetchStats();
  };

  const deleteChannelPost = async (postId: string) => {
    const { error } = await supabase.from("channel_posts").delete().eq("id", postId);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Channel post deleted"); fetchChannelPosts(); fetchStats();
  };

  const boostChannelPostViews = async (postId: string) => {
    const post = channelPosts.find(p => p.id === postId);
    const { error } = await supabase.from("channel_posts").update({ views: (post?.views || 0) + 87 } as any).eq("id", postId);
    if (error) { toast.error("Failed"); return; }
    toast.success("+87 views");
    setChannelPosts(prev => prev.map(p => p.id === postId ? { ...p, views: (p.views || 0) + 87 } : p));
  };

  const boostChannelPostLikes = async (postId: string) => {
    const post = channelPosts.find(p => p.id === postId);
    const { error } = await supabase.from("channel_posts").update({ likes: (post?.likes || 0) + 17 } as any).eq("id", postId);
    if (error) { toast.error("Failed"); return; }
    toast.success("+17 likes");
    setChannelPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + 17 } : p));
  };

  useEffect(() => {
    if (isAdmin) {
      fetchStats();
      fetchPayments();
      fetchTopReporters();
      fetchReferrals();
      fetchBroadcastHistory();
      fetchUserActivity();
      fetchChannelPosts();
      fetchAllComments();
    }
  }, [isAdmin]);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, roleFilter]);

  useEffect(() => {
    if (isAdmin) fetchNews();
  }, [isAdmin, newsStatus]);

  useEffect(() => {
    if (isAdmin) fetchChannelPosts();
  }, [isAdmin, channelPostStatus]);

  if (!isAdmin) {
    return (
      <AppLayout headerTitle="Admin Panel" showSearch={false}>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <Shield className="w-12 h-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Access denied. Admin only.</p>
          <Button className="mt-4" onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </AppLayout>
    );
  }

  // ----------- ACTIONS -----------
  const updateUserRole = async (userId: string, newRole: string) => {
    const { error } = await supabase.from("profiles").update({ role: newRole as any }).eq("id", userId);
    if (error) { toast.error("Failed to update role"); return; }
    toast.success("Role updated");
    fetchUsers(); fetchStats();
  };

  const updateUserCategory = async (userId: string, newCategory: string) => {
    const { error } = await supabase.from("profiles").update({ category: newCategory as any }).eq("id", userId);
    if (error) { toast.error("Failed to update category"); return; }
    toast.success("Category updated");
    fetchUsers();
  };

  const addManualPayment = async () => {
    if (!manualPaymentUserId || !manualPaymentAmount) { toast.error("Select user and enter amount"); return; }
    const { error } = await supabase.from("payments").insert({
      user_id: manualPaymentUserId,
      amount: Number(manualPaymentAmount),
      payment_type: manualPaymentType as any,
      status: "paid",
      razorpay_payment_id: `manual_${Date.now()}`,
    });
    if (error) { toast.error("Failed: " + error.message); return; }
    toast.success("Manual payment recorded");
    setManualPaymentUserId(""); setManualPaymentAmount("");
    fetchPayments(); fetchStats();
  };

  const addManualPayout = async () => {
    if (!manualPayoutUserId || !manualPayoutAmount) { toast.error("Select user and enter amount"); return; }
    const amount = Number(manualPayoutAmount);
    const { error } = await supabase.rpc("increment_payout" as any, { target_id: manualPayoutUserId, payout_amount: amount });
    if (error) { toast.error("Failed: " + error.message); return; }
    toast.success(`₹${amount} payout added`);
    setManualPayoutUserId(""); setManualPayoutAmount("");
    fetchUsers(); fetchStats();
  };

  const approveNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("id", newsId);
    if (error) { toast.error("Failed to approve"); return; }
    toast.success("News approved"); fetchNews(); fetchStats();
  };

  const rejectNews = async (newsId: string) => {
    const { error } = await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId);
    if (error) { toast.error("Failed to reject"); return; }
    toast.success("News rejected"); fetchNews(); fetchStats();
  };

  const toggleFeatured = async (newsId: string, current: boolean) => {
    const { error } = await supabase.from("news").update({ is_featured: !current }).eq("id", newsId);
    if (error) { toast.error("Failed to update"); return; }
    toast.success(current ? "Removed from featured" : "Marked as featured"); fetchNews();
  };

  const deleteNews = async (newsId: string) => {
    const { error } = await supabase.from("news").delete().eq("id", newsId);
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("News deleted"); fetchNews(); fetchStats();
  };

  const boostViews = async (newsId: string) => {
    const { error } = await supabase.rpc("increment_views", { news_id: newsId });
    // Call 87 times worth - use direct update instead
    const news = newsList.find(n => n.id === newsId);
    const currentViews = news?.views || 0;
    const { error: err } = await supabase.from("news").update({ views: currentViews + 87 }).eq("id", newsId);
    if (err) { toast.error("Failed to boost views"); return; }
    toast.success("+87 views added");
    setNewsList(prev => prev.map(n => n.id === newsId ? { ...n, views: (n.views || 0) + 87 } : n));
    if (selectedNews?.id === newsId) setSelectedNews(prev => prev ? { ...prev, views: (prev.views || 0) + 87 } : prev);
  };

  const boostLikes = async (newsId: string) => {
    const news = newsList.find(n => n.id === newsId);
    const currentLikes = news?.likes || 0;
    const { error } = await supabase.from("news").update({ likes: currentLikes + 17 }).eq("id", newsId);
    if (error) { toast.error("Failed to boost likes"); return; }
    toast.success("+17 likes added");
    setNewsList(prev => prev.map(n => n.id === newsId ? { ...n, likes: (n.likes || 0) + 17 } : n));
    if (selectedNews?.id === newsId) setSelectedNews(prev => prev ? { ...prev, likes: (prev.likes || 0) + 17 } : prev);
  };

  const banUser = async (userId: string) => {
    const { error } = await supabase.from("profiles").update({ approval_status: "rejected" as any }).eq("id", userId);
    if (error) { toast.error("Failed to ban user"); return; }
    toast.success("User banned"); fetchUsers();
  };

  const markPayout = async (userId: string, amount: number) => {
    const { error } = await supabase.from("profiles").update({ pending_payout: 0 } as any).eq("id", userId);
    if (error) { toast.error("Failed to process payout"); return; }
    toast.success(`Payout of ₹${amount} marked as completed`);
    fetchUsers(); fetchStats();
  };

  const sendBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) {
      toast.error("Please fill in both title and message"); return;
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
        user_id: uid, title: broadcastTitle, message: broadcastMessage, type: "broadcast",
      }));
      for (let i = 0; i < notifications.length; i += 100) {
        await supabase.from("notifications").insert(notifications.slice(i, i + 100));
      }
      toast.success(`Broadcast sent to ${targetUsers.length} users`);
      setBroadcastTitle(""); setBroadcastMessage("");
      fetchBroadcastHistory();
    } catch { toast.error("Failed to send broadcast"); }
    finally { setSending(false); }
  };

  const deleteBroadcast = async (title: string, createdAtPrefix: string) => {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("type", "broadcast")
      .eq("title", title)
      .gte("created_at", createdAtPrefix + ":00")
      .lt("created_at", createdAtPrefix + ":59.999");
    if (error) { toast.error("Failed to delete"); return; }
    toast.success("Broadcast deleted"); fetchBroadcastHistory();
  };

  const filteredUsers = users.filter(u =>
    u.full_name.toLowerCase().includes(userSearch.toLowerCase()) ||
    u.username.toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.employment_id || "").toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.referral_code || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredNews = newsList.filter(n =>
    n.caption.toLowerCase().includes(newsSearch.toLowerCase()) ||
    (n.reporter?.full_name || "").toLowerCase().includes(newsSearch.toLowerCase())
  );

  const filteredChannelPosts = channelPosts.filter(p =>
    p.title.toLowerCase().includes(channelPostSearch.toLowerCase()) ||
    (p.channel?.full_name || "").toLowerCase().includes(channelPostSearch.toLowerCase())
  );

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = {
      free: "bg-muted text-muted-foreground",
      paid: "bg-accent/10 text-accent",
      reporter: "bg-primary/10 text-primary",
      bureau: "bg-purple-500/10 text-purple-500",
      state_bureau: "bg-orange-500/10 text-orange-500",
      admin: "bg-yellow-500/10 text-yellow-500",
      channel: "bg-blue-500/10 text-blue-500",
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

  // Chart data
  const userDistributionData = [
    { name: "Free", value: stats.freeUsers },
    { name: "Supporter", value: stats.supporters },
    { name: "Reporter", value: stats.activeReporters },
    { name: "Bureau", value: stats.bureauChiefs },
    { name: "State Bureau", value: stats.stateBureaus },
  ].filter(d => d.value > 0);

  const newsStatusData = [
    { name: "Approved", value: stats.approvedNews },
    { name: "Pending", value: stats.pendingNews },
    { name: "Rejected", value: stats.rejectedNews },
  ].filter(d => d.value > 0);

  const revenueByType = payments.reduce((acc, p) => {
    const type = p.payment_type.replace(/_/g, " ");
    acc[type] = (acc[type] || 0) + Number(p.amount);
    return acc;
  }, {} as Record<string, number>);
  const revenueChartData = Object.entries(revenueByType).map(([name, value]) => ({ name, value }));

  const InfoRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | React.ReactNode }) => (
    <div className="flex items-start gap-3 py-2">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[10px] text-muted-foreground">{label}</p>
        <div className="text-sm font-medium break-all">{value || "-"}</div>
      </div>
    </div>
  );

  return (
    <AppLayout headerTitle="Admin Panel" showSearch={false}>
      <div className="p-4 pb-24 max-w-6xl mx-auto">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <ScrollArea className="w-full">
            <TabsList className="inline-flex w-auto min-w-full mb-4 h-10">
              <TabsTrigger value="overview" className="text-xs"><BarChart3 className="w-3.5 h-3.5 mr-1" />Overview</TabsTrigger>
              <TabsTrigger value="users" className="text-xs"><Users className="w-3.5 h-3.5 mr-1" />Users</TabsTrigger>
              <TabsTrigger value="news" className="text-xs"><Video className="w-3.5 h-3.5 mr-1" />News</TabsTrigger>
              <TabsTrigger value="channels" className="text-xs"><Tv className="w-3.5 h-3.5 mr-1" />Channels</TabsTrigger>
              <TabsTrigger value="comments" className="text-xs"><MessageSquare className="w-3.5 h-3.5 mr-1" />Comments</TabsTrigger>
              <TabsTrigger value="payments" className="text-xs"><DollarSign className="w-3.5 h-3.5 mr-1" />Payments</TabsTrigger>
              <TabsTrigger value="referrals" className="text-xs"><Gift className="w-3.5 h-3.5 mr-1" />Referrals</TabsTrigger>
              <TabsTrigger value="payouts" className="text-xs"><Wallet className="w-3.5 h-3.5 mr-1" />Payouts</TabsTrigger>
              <TabsTrigger value="broadcast" className="text-xs"><Send className="w-3.5 h-3.5 mr-1" />Broadcast</TabsTrigger>
              <TabsTrigger value="settings" className="text-xs"><Settings className="w-3.5 h-3.5 mr-1" />Settings</TabsTrigger>
            </TabsList>
          </ScrollArea>

          {/* ===================== OVERVIEW ===================== */}
          <TabsContent value="overview">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
              {[
                { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-accent", bg: "bg-accent/10", click: () => setActiveTab("users") },
                { label: "Total Content", value: stats.totalNews, icon: Video, color: "text-primary", bg: "bg-primary/10", click: () => setActiveTab("news") },
                { label: "Revenue (₹)", value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-green-500", bg: "bg-green-500/10", click: () => setActiveTab("payments") },
                { label: "Reporters", value: stats.activeReporters, icon: UserPlus, color: "text-orange-500", bg: "bg-orange-500/10", click: () => { setRoleFilter("reporter"); setActiveTab("users"); } },
                { label: "Pending Review", value: stats.pendingNews, icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10", click: () => { setNewsStatus("pending"); setActiveTab("news"); } },
                { label: "Today Signups", value: stats.todaySignups, icon: TrendingUp, color: "text-accent", bg: "bg-accent/10" },
                { label: "Total Views", value: stats.totalViews.toLocaleString(), icon: Eye, color: "text-blue-500", bg: "bg-blue-500/10" },
                { label: "Total Likes", value: stats.totalLikes.toLocaleString(), icon: Heart, color: "text-pink-500", bg: "bg-pink-500/10" },
                { label: "Comments", value: stats.totalComments.toLocaleString(), icon: MessageSquare, color: "text-accent", bg: "bg-accent/10" },
                { label: "Followers (Total)", value: stats.totalFollows.toLocaleString(), icon: UserPlus, color: "text-blue-500", bg: "bg-blue-500/10" },
                { label: "Ad Boost News", value: stats.adBoostNews, icon: Megaphone, color: "text-yellow-500", bg: "bg-yellow-500/10" },
                { label: "Pending Payouts", value: `₹${stats.totalPendingPayouts.toLocaleString()}`, icon: Wallet, color: "text-orange-500", bg: "bg-orange-500/10", click: () => setActiveTab("payouts") },
                { label: "Channels", value: stats.totalChannels, icon: Tv, color: "text-blue-500", bg: "bg-blue-500/10", click: () => setActiveTab("channels") },
                { label: "Channel Posts", value: stats.totalChannelPosts, icon: FileText, color: "text-accent", bg: "bg-accent/10", click: () => setActiveTab("channels") },
                { label: "Pending Ch. Posts", value: stats.pendingChannelPosts, icon: Clock, color: "text-yellow-500", bg: "bg-yellow-500/10", click: () => { setChannelPostStatus("pending"); setActiveTab("channels"); } },
                { label: "Subscriptions", value: stats.totalChannelSubscriptions, icon: Users, color: "text-purple-500", bg: "bg-purple-500/10" },
              ].map((stat) => (
                <motion.div key={stat.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                  className={stat.click ? "cursor-pointer" : ""} onClick={stat.click}>
                  <Card className="border-border hover:border-primary/30 transition-colors">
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

            {/* Charts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="font-headline text-sm mb-3 text-foreground">User Distribution</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={userDistributionData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        {userDistributionData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                      </Pie>
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="font-headline text-sm mb-3 text-foreground">News Status</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie data={newsStatusData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                        <Cell fill="hsl(142, 71%, 45%)" /><Cell fill="hsl(45, 93%, 47%)" /><Cell fill="hsl(0, 84%, 50%)" />
                      </Pie>
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                    </PieChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
              <Card className="border-border">
                <CardContent className="p-4">
                  <h3 className="font-headline text-sm mb-3 text-foreground">Revenue Breakdown</h3>
                  {revenueChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={revenueChartData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name }) => name}>
                          {revenueChartData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                        </Pie>
                        <Tooltip formatter={(v: number) => `₹${v.toLocaleString()}`} contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">No revenue data</div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Top Earners */}
            <Card className="border-border mb-6">
              <CardContent className="p-4">
                <h3 className="font-headline text-sm mb-1 text-foreground">Top Earners & Pending Payouts</h3>
                <p className="text-[10px] text-muted-foreground mb-3">Click on Payouts tab to manage payouts</p>
                {topReporters.length > 0 ? (
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={topReporters} layout="vertical" margin={{ left: 10, right: 20 }}>
                      <XAxis type="number" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }} />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fill: "hsl(var(--foreground))", fontSize: 11 }} />
                      <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, color: "hsl(var(--foreground))" }} formatter={(v: number) => `₹${v}`} />
                      <Legend />
                      <Bar dataKey="likes" name="Total Earned (₹)" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} />
                      <Bar dataKey="payout" name="Pending Payout (₹)" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center h-[200px] text-muted-foreground text-sm">No earner data yet</div>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <h3 className="font-headline text-lg mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => { setNewsStatus("pending"); setActiveTab("news"); }}>
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                <span className="text-xs">Review Pending ({stats.pendingNews})</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setActiveTab("payouts")}>
                <Wallet className="w-5 h-5 text-orange-500" />
                <span className="text-xs">Process Payouts (₹{stats.totalPendingPayouts})</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => setActiveTab("broadcast")}>
                <Send className="w-5 h-5 text-accent" />
                <span className="text-xs">Send Broadcast</span>
              </Button>
              <Button variant="outline" className="h-auto py-4 flex flex-col gap-2" onClick={() => exportCSV(users, "all-users")}>
                <FileText className="w-5 h-5 text-green-500" />
                <span className="text-xs">Export All Data</span>
              </Button>
            </div>
          </TabsContent>

          {/* ===================== USERS ===================== */}
          <TabsContent value="users">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search by name, username, email, ID, referral code..." className="pl-10 h-9" value={userSearch} onChange={(e) => setUserSearch(e.target.value)} />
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
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => exportCSV(users, "users")}><Download className="w-4 h-4" /></Button>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => { fetchUsers(); fetchUserActivity(); }}><RefreshCw className="w-4 h-4" /></Button>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{filteredUsers.length} users found — click any user for full details</p>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Role / ID</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Category</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Referral Code</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Location</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Time (30d)</TableHead>
                    <TableHead className="text-xs hidden lg:table-cell">Earnings</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((u) => (
                    <TableRow key={u.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => openUserDetail(u)}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-8 h-8">
                            <AvatarImage src={u.avatar_url || undefined} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{u.full_name.charAt(0)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium leading-tight">{u.full_name}</p>
                            <p className="text-[10px] text-muted-foreground">@{u.username} {u.email ? `• ${u.email}` : ""}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium", roleBadge(u.role))}>{ROLE_LABELS[u.role] || u.role}</span>
                        {u.employment_id && <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{u.employment_id}</p>}
                      </TableCell>
                      <TableCell className="hidden md:table-cell" onClick={(e) => e.stopPropagation()}>
                        <Select value={u.category || ""} onValueChange={(v) => updateUserCategory(u.id, v)}>
                          <SelectTrigger className="w-28 h-7 text-[10px]"><SelectValue placeholder="Set category" /></SelectTrigger>
                          <SelectContent>
                            {NEWS_CATEGORIES.map(cat => (
                              <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs font-mono text-muted-foreground">
                        {u.referral_code || "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {u.district ? `${u.district}, ` : ""}{u.state || "-"}
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs">
                        <div className="flex items-center gap-1">
                          <Timer className="w-3 h-3 text-muted-foreground" />
                          <span>{formatDuration(userActivityMap.get(u.id) || 0)}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell text-xs">
                        <div>
                          <span className="font-medium">₹{u.total_earnings || 0}</span>
                          {(u.pending_payout || 0) > 0 && (
                            <span className="text-orange-500 ml-1">(₹{u.pending_payout} pending)</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-1">
                          <Select value={u.role} onValueChange={(v) => updateUserRole(u.id, v)}>
                            <SelectTrigger className="w-24 h-7 text-[10px]"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="free">Free</SelectItem>
                              <SelectItem value="paid">Supporter</SelectItem>
                              <SelectItem value="reporter">Reporter</SelectItem>
                              <SelectItem value="bureau">Bureau</SelectItem>
                              <SelectItem value="state_bureau">State Bureau</SelectItem>
                              <SelectItem value="channel">Channel</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => banUser(u.id)} title="Ban User">
                            <Ban className="w-3.5 h-3.5" />
                          </Button>
                          {u.approval_status === "rejected" && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500 hover:text-green-600" onClick={() => approveUser(u.id)} title="Approve User">
                              <UserCheck className="w-3.5 h-3.5" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-orange-500 hover:text-orange-600" onClick={() => resetUserPayout(u.id)} title="Reset Earnings">
                            <RotateCcw className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { if (window.confirm(`Delete ${u.full_name}? This cannot be undone.`)) deleteUser(u.id); }} title="Delete User">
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

          {/* ===================== CONTENT ===================== */}
          <TabsContent value="news">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search content..." className="pl-10 h-9" value={newsSearch} onChange={(e) => setNewsSearch(e.target.value)} />
              </div>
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
              {stats.pendingNews > 0 && (
                <Button size="sm" className="h-9 bg-green-600 hover:bg-green-700 text-white" onClick={() => { if (window.confirm(`Approve all ${stats.pendingNews} pending news?`)) bulkApproveAllPendingNews(); }}>
                  <CheckCircle className="w-3.5 h-3.5 mr-1.5" />Approve All
                </Button>
              )}
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchNews}><RefreshCw className="w-4 h-4" /></Button>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{filteredNews.length} items — click to view & play</p>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">Content</TableHead>
                    <TableHead className="text-xs">Reporter</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Location</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Stats</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredNews.map((n) => (
                    <TableRow key={n.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => openNewsDetail(n)}>
                      <TableCell className="max-w-[200px]">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                            <Play className="w-4 h-4 text-primary" />
                          </div>
                          <div>
                            <p className="text-sm truncate font-medium">{n.caption}</p>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span className="text-[10px] text-muted-foreground capitalize">{n.category}</span>
                              <span className="text-[10px] text-muted-foreground">•</span>
                              <span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                              {n.is_featured && <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />}
                              {n.with_ad && <Megaphone className="w-3 h-3 text-yellow-500" />}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs">
                        <div>
                          <p>{n.reporter?.full_name || "Unknown"}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">{n.reporter?.category || "-"}</p>
                          <p className="text-[10px] text-muted-foreground">{n.reporter?.district ? `${n.reporter.district}, ` : ""}{n.reporter?.state || "-"}</p>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                        {n.city ? `${n.city}, ` : ""}{n.state || "-"}
                      </TableCell>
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
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-0.5 flex-wrap">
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
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-500 hover:text-blue-600" title="+87 Views" onClick={() => boostViews(n.id)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-pink-500 hover:text-pink-600" title="+17 Likes" onClick={() => boostLikes(n.id)}>
                            <Heart className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleFeatured(n.id, !!n.is_featured)}>
                            <Star className={cn("w-3.5 h-3.5", n.is_featured ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground")} />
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

          {/* ===================== CHANNELS ===================== */}
          <TabsContent value="channels">
            <div className="flex flex-col md:flex-row gap-3 mb-4">
              <div className="grid grid-cols-3 gap-3 flex-1">
                <Card className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-xl font-headline">{stats.totalChannels}</p>
                    <p className="text-[10px] text-muted-foreground">Channels</p>
                  </CardContent>
                </Card>
                <Card className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-xl font-headline">{stats.totalChannelPosts}</p>
                    <p className="text-[10px] text-muted-foreground">Total Posts</p>
                  </CardContent>
                </Card>
                <Card className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-xl font-headline">{stats.totalChannelSubscriptions}</p>
                    <p className="text-[10px] text-muted-foreground">Subscriptions</p>
                  </CardContent>
                </Card>
              </div>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search channel posts..." className="pl-9 h-9 text-sm" value={channelPostSearch} onChange={e => setChannelPostSearch(e.target.value)} />
                </div>
                <Select value={channelPostStatus} onValueChange={setChannelPostStatus}>
                  <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="approved">Approved</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                  </SelectContent>
                </Select>
                {stats.pendingChannelPosts > 0 && (
                  <Button size="sm" className="h-9 bg-green-600 hover:bg-green-700 text-white" onClick={() => { if (window.confirm(`Approve all ${stats.pendingChannelPosts} pending channel posts?`)) bulkApproveAllPendingChannelPosts(); }}>
                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" />Approve All
                  </Button>
                )}
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchChannelPosts}><RefreshCw className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">Post</TableHead>
                    <TableHead className="text-xs">Channel</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Stats</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {channelPostsLoading ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">Loading...</TableCell></TableRow>
                  ) : filteredChannelPosts.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-sm text-muted-foreground">No channel posts</TableCell></TableRow>
                  ) : filteredChannelPosts.map(p => (
                    <TableRow key={p.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => { setSelectedChannelPost(p); setChannelPostDetailOpen(true); }}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                            {p.post_type === "video" ? <Play className="w-4 h-4 text-primary" /> : p.post_type === "image" ? <Image className="w-4 h-4 text-accent" /> : <FileText className="w-4 h-4 text-muted-foreground" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate max-w-[200px]">{p.title}</p>
                            <p className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-xs font-medium">{p.channel?.full_name || "Unknown"}</p>
                          <p className="text-[10px] text-muted-foreground">@{p.channel?.username}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-[10px] font-medium capitalize px-2 py-0.5 rounded-full bg-muted">{p.post_type}</span>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{p.views || 0}</span>
                          <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" />{p.likes || 0}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          p.status === "approved" ? "bg-green-500/10 text-green-500" : p.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                        )}>{p.status}</span>
                      </TableCell>
                      <TableCell onClick={e => e.stopPropagation()}>
                        <div className="flex items-center gap-0.5 flex-wrap">
                          {p.status === "pending" && (
                            <>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-green-500" onClick={() => approveChannelPost(p.id)}><CheckCircle className="w-4 h-4" /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => rejectChannelPost(p.id)}><XCircle className="w-4 h-4" /></Button>
                            </>
                          )}
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-500" title="+87 Views" onClick={() => boostChannelPostViews(p.id)}><Eye className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-pink-500" title="+17 Likes" onClick={() => boostChannelPostLikes(p.id)}><Heart className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteChannelPost(p.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* ===== Channel Subscribers Detail ===== */}
            <ChannelSubscribersSection users={users} />

            {/* ===== Reporter Followers Detail ===== */}
            <ReporterFollowersSection users={users} />
          </TabsContent>

          {/* ===================== PAYMENTS ===================== */}
          <TabsContent value="payments">
            {/* Stats cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: "Total Revenue", value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign },
                { label: "Subscriptions", value: payments.filter(p => p.payment_type.includes("subscription")).length, icon: CreditCard },
                { label: "Ad Boost Payments", value: payments.filter(p => p.payment_type === "ad_boost").length, icon: Megaphone },
                { label: "Ad Boost Revenue", value: `₹${payments.filter(p => p.payment_type === "ad_boost" && (p.status === "paid" || p.status === "completed")).reduce((s, p) => s + Number(p.amount), 0).toLocaleString()}`, icon: TrendingUp },
              ].map(s => (
                <Card key={s.label} className="border-border">
                  <CardContent className="p-3 flex items-center gap-2">
                    <s.icon className="w-4 h-4 text-primary shrink-0" />
                    <div>
                      <p className="text-lg font-headline">{s.value}</p>
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Manual Payment Form */}
            <Card className="border-border mb-4">
              <CardContent className="p-4">
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2"><DollarSign className="w-4 h-4" /> Add Manual Payment</h4>
                <div className="flex flex-col md:flex-row items-end gap-3">
                  <div className="flex-1 w-full">
                    <label className="text-[10px] text-muted-foreground mb-1 block">User</label>
                    <Select value={manualPaymentUserId} onValueChange={setManualPaymentUserId}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>
                        {users.slice(0, 100).map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.full_name} (@{u.username})</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-full md:w-40">
                    <label className="text-[10px] text-muted-foreground mb-1 block">Amount (₹)</label>
                    <Input type="number" placeholder="560" value={manualPaymentAmount} onChange={e => setManualPaymentAmount(e.target.value)} className="h-9 text-xs" />
                  </div>
                  <div className="w-full md:w-40">
                    <label className="text-[10px] text-muted-foreground mb-1 block">Type</label>
                    <Select value={manualPaymentType} onValueChange={setManualPaymentType}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="subscription_paid">Supporter Sub</SelectItem>
                        <SelectItem value="subscription_reporter">Reporter Sub</SelectItem>
                        <SelectItem value="ad_boost">Ad Boost</SelectItem>
                        <SelectItem value="referral_payout">Referral Payout</SelectItem>
                        <SelectItem value="likes_payout">Likes Payout</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button size="sm" className="h-9" onClick={addManualPayment}>Add Payment</Button>
                </div>
              </CardContent>
            </Card>

            <div className="flex justify-between mb-3">
              <p className="text-xs text-muted-foreground">{payments.length} total payments</p>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => exportCSV(payments, "payments")}>
                  <Download className="w-3.5 h-3.5 mr-1.5" />Export CSV
                </Button>
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchPayments}><RefreshCw className="w-4 h-4" /></Button>
              </div>
            </div>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Amount</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Razorpay ID</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payments.length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No payments yet</TableCell></TableRow>
                  ) : payments.map((p) => (
                    <TableRow key={p.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => {
                      const user = users.find(u => u.id === p.user_id);
                      if (user) openUserDetail(user);
                    }}>
                      <TableCell className="text-sm font-medium">{p.user?.full_name || "Unknown"}</TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          p.payment_type === "ad_boost" ? "bg-yellow-500/10 text-yellow-500" : p.payment_type.includes("subscription") ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                        )}>{p.payment_type.replace(/_/g, " ")}</span>
                      </TableCell>
                      <TableCell className="text-sm font-bold text-green-500">₹{Number(p.amount).toLocaleString()}</TableCell>
                      <TableCell className="hidden md:table-cell text-[10px] text-muted-foreground font-mono">{p.razorpay_payment_id || "-"}</TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          p.status === "completed" || p.status === "paid" ? "bg-green-500/10 text-green-500" : p.status === "pending" || p.status === "created" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                        )}>{p.status}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ===================== REFERRALS ===================== */}
          <TabsContent value="referrals">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline text-lg">Referral Tracking</h3>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => exportCSV(referrals, "referrals")}><Download className="w-3.5 h-3.5 mr-1.5" />Export</Button>
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchReferrals}><RefreshCw className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
              {[
                { label: "Total Referrals", value: referrals.length },
                { label: "Reporter Referrals", value: referrals.filter(r => r.referral_type === "reporter_signup").length },
                { label: "Supporter Referrals", value: referrals.filter(r => r.referral_type === "supporter_signup").length },
                { label: "Ad Boost News", value: stats.adBoostNews },
                { label: "Pending Payout", value: referrals.filter(r => r.status === "pending").length },
              ].map(s => (
                <Card key={s.label} className="border-border">
                  <CardContent className="p-3 text-center">
                    <p className="text-xl font-headline">{s.value}</p>
                    <p className="text-[10px] text-muted-foreground">{s.label}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Ad Boost Payment Tracking */}
            <Card className="border-border mb-4">
              <CardContent className="p-4">
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><Megaphone className="w-4 h-4 text-yellow-500" /> Ad Boost Payment Tracking</h4>
                <div className="rounded-lg border border-border overflow-auto max-h-48">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-xs">Reporter</TableHead>
                        <TableHead className="text-xs">Amount</TableHead>
                        <TableHead className="text-xs">Status</TableHead>
                        <TableHead className="text-xs">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments.filter(p => p.payment_type === "ad_boost").length === 0 ? (
                        <TableRow><TableCell colSpan={4} className="text-center text-xs text-muted-foreground py-4">No ad boost payments</TableCell></TableRow>
                      ) : payments.filter(p => p.payment_type === "ad_boost").map(p => (
                        <TableRow key={p.id} className="hover:bg-muted/30">
                          <TableCell className="text-xs font-medium">{p.user?.full_name || "Unknown"}</TableCell>
                          <TableCell className="text-xs font-bold text-green-500">₹{Number(p.amount).toLocaleString()}</TableCell>
                          <TableCell>
                            <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                              p.status === "paid" || p.status === "completed" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                            )}>{p.status}</span>
                          </TableCell>
                          <TableCell className="text-[10px] text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            {/* Users with referred_by set */}
            <Card className="border-border mb-4">
              <CardContent className="p-4">
                <h4 className="text-sm font-medium mb-2">Users Referred By (from profiles)</h4>
                <div className="rounded-lg border border-border overflow-auto max-h-48">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead className="text-xs">User</TableHead>
                        <TableHead className="text-xs">Role</TableHead>
                        <TableHead className="text-xs">Referred By</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {users.filter(u => u.referred_by).length === 0 ? (
                        <TableRow><TableCell colSpan={3} className="text-center text-xs text-muted-foreground py-4">No referred users</TableCell></TableRow>
                      ) : users.filter(u => u.referred_by).map(u => {
                        const referrer = users.find(r => r.id === u.referred_by);
                        return (
                          <TableRow key={u.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => openUserDetail(u)}>
                            <TableCell className="text-xs font-medium">{u.full_name} (@{u.username})</TableCell>
                            <TableCell><span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium", roleBadge(u.role))}>{ROLE_LABELS[u.role]}</span></TableCell>
                            <TableCell className="text-xs">
                              {referrer ? `${referrer.full_name} (${referrer.referral_code || "N/A"})` : u.referred_by?.slice(0, 8) + "..."}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>

            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">Referrer (Code)</TableHead>
                    <TableHead className="text-xs">Referred User</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs">Commissions</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                    <TableHead className="text-xs">Date</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {referralsLoading ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-sm text-muted-foreground">Loading...</TableCell></TableRow>
                  ) : referrals.length === 0 ? (
                    <TableRow><TableCell colSpan={7} className="text-center py-8 text-sm text-muted-foreground">No referrals yet</TableCell></TableRow>
                  ) : referrals.map((r) => (
                    <TableRow key={r.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium">{r.referrer?.full_name || "Unknown"}</p>
                          <p className="text-[10px] text-muted-foreground font-mono">{r.referrer?.referral_code || "-"}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">{r.referrer_role}</p>
                        </div>
                      </TableCell>
                      <TableCell><p className="text-sm">{r.referred?.full_name || "Unknown"}</p></TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          r.referral_type === "reporter_signup" ? "bg-primary/10 text-primary" : "bg-accent/10 text-accent"
                        )}>{r.referral_type.replace(/_/g, " ")}</span>
                      </TableCell>
                      <TableCell>
                        <div className="text-[10px] space-y-0.5">
                          <p>Referrer: <span className="font-medium">₹{r.referrer_commission}</span></p>
                          {r.bureau_commission > 0 && <p>Bureau: <span className="font-medium">₹{r.bureau_commission}</span> ({r.bureau?.full_name})</p>}
                          {r.state_bureau_commission > 0 && <p>State: <span className="font-medium">₹{r.state_bureau_commission}</span> ({r.state_bureau?.full_name})</p>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                          r.status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500"
                        )}>{r.status}</span>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {r.status === "pending" && (
                          <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white" onClick={async () => {
                            await supabase.from("referral_tracking").update({ status: "paid", paid_at: new Date().toISOString() } as any).eq("id", r.id);
                            toast.success("Marked as paid"); fetchReferrals();
                          }}>Mark Paid</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ===================== PAYOUTS ===================== */}
          <TabsContent value="payouts">
            <div className="grid grid-cols-2 gap-3 mb-4">
              <Card className="border-border">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 flex items-center justify-center">
                    <Wallet className="w-5 h-5 text-orange-500" />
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
                    <p>• Reporter Referrals: ₹50-300</p>
                    <p>• Supporter Referrals: ₹150</p>
                    <p>• Ad Boost: Bureau ₹100, State ₹150</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Manual Payout Form */}
            <Card className="border-border mb-4">
              <CardContent className="p-4">
                <h4 className="text-sm font-medium mb-3 flex items-center gap-2"><Wallet className="w-4 h-4" /> Add Manual Payout</h4>
                <div className="flex flex-col md:flex-row items-end gap-3">
                  <div className="flex-1 w-full">
                    <label className="text-[10px] text-muted-foreground mb-1 block">User</label>
                    <Select value={manualPayoutUserId} onValueChange={setManualPayoutUserId}>
                      <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Select user" /></SelectTrigger>
                      <SelectContent>
                        {users.filter(u => ["reporter", "bureau", "state_bureau"].includes(u.role)).map(u => (
                          <SelectItem key={u.id} value={u.id}>{u.full_name} (@{u.username}) - {ROLE_LABELS[u.role]}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-full md:w-40">
                    <label className="text-[10px] text-muted-foreground mb-1 block">Amount (₹)</label>
                    <Input type="number" placeholder="150" value={manualPayoutAmount} onChange={e => setManualPayoutAmount(e.target.value)} className="h-9 text-xs" />
                  </div>
                  <Button size="sm" className="h-9" onClick={addManualPayout}>Add Payout</Button>
                </div>
              </CardContent>
            </Card>

            <h3 className="font-headline text-lg mb-3">Pending Payouts</h3>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Role / ID</TableHead>
                    <TableHead className="text-xs">Location</TableHead>
                    <TableHead className="text-xs">Total Earned</TableHead>
                    <TableHead className="text-xs">Pending</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.filter(u => (u.pending_payout || 0) > 0).length === 0 ? (
                    <TableRow><TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">No pending payouts</TableCell></TableRow>
                  ) : users.filter(u => (u.pending_payout || 0) > 0).map((u) => (
                    <TableRow key={u.id} className="hover:bg-muted/30 cursor-pointer" onClick={() => openUserDetail(u)}>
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
                        {u.employment_id && <p className="text-[10px] text-muted-foreground font-mono mt-0.5">{u.employment_id}</p>}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{u.district ? `${u.district}, ` : ""}{u.state || "-"}</TableCell>
                      <TableCell className="text-xs font-medium">₹{u.total_earnings || 0}</TableCell>
                      <TableCell className="text-sm font-bold text-orange-500">₹{u.pending_payout || 0}</TableCell>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-700 text-white" onClick={() => markPayout(u.id, u.pending_payout || 0)}>
                          Mark Paid
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ===================== BROADCAST ===================== */}
          <TabsContent value="broadcast">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-border">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Send className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-headline text-xl">Send Broadcast</h3>
                      <p className="text-sm text-muted-foreground">Notify all or specific users</p>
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
                          <SelectItem value="channel">Channels ({stats.totalChannels})</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Title</label>
                      <Input placeholder="Notification title..." value={broadcastTitle} onChange={(e) => setBroadcastTitle(e.target.value)} className="h-10" />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Message</label>
                      <Textarea placeholder="Write your broadcast message..." value={broadcastMessage} onChange={(e) => setBroadcastMessage(e.target.value)} rows={4} />
                    </div>
                    <Button className="w-full h-11" onClick={sendBroadcast} disabled={sending || !broadcastTitle.trim() || !broadcastMessage.trim()}>
                      {sending ? "Sending..." : <><Send className="w-4 h-4 mr-2" />Send Broadcast</>}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardContent className="p-6">
                  <h3 className="font-headline text-lg mb-4">Broadcast History</h3>
                  <ScrollArea className="h-[400px]">
                    {broadcastHistory.length === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-8">No broadcasts sent yet</p>
                    ) : broadcastHistory.map((b, i) => (
                      <div key={i} className="p-3 rounded-lg border border-border mb-2 hover:bg-muted/30">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{b.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{b.message}</p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <span className="text-[10px] text-muted-foreground">{new Date(b.created_at).toLocaleString()}</span>
                              <span className="text-[10px] bg-accent/10 text-accent px-1.5 py-0.5 rounded-full">Sent to {b.count} users</span>
                            </div>
                          </div>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive shrink-0"
                            onClick={() => deleteBroadcast(b.title, b.created_at.slice(0, 16))}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* ===================== COMMENTS ===================== */}
          <TabsContent value="comments">
            <div className="flex items-center gap-2 mb-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input placeholder="Search comments..." className="pl-10 h-9" value={commentSearch} onChange={(e) => setCommentSearch(e.target.value)} />
              </div>
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={fetchAllComments}><RefreshCw className="w-4 h-4" /></Button>
            </div>
            <p className="text-xs text-muted-foreground mb-3">{allComments.length} total comments</p>
            <div className="rounded-xl border border-border overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="text-xs">User</TableHead>
                    <TableHead className="text-xs">Comment</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">On News</TableHead>
                    <TableHead className="text-xs hidden md:table-cell">Date</TableHead>
                    <TableHead className="text-xs">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {commentsLoading ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-sm text-muted-foreground">Loading...</TableCell></TableRow>
                  ) : allComments.filter(c =>
                    c.content.toLowerCase().includes(commentSearch.toLowerCase()) ||
                    (c.user?.full_name || "").toLowerCase().includes(commentSearch.toLowerCase())
                  ).length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="text-center py-8 text-sm text-muted-foreground">No comments found</TableCell></TableRow>
                  ) : allComments.filter(c =>
                    c.content.toLowerCase().includes(commentSearch.toLowerCase()) ||
                    (c.user?.full_name || "").toLowerCase().includes(commentSearch.toLowerCase())
                  ).map(c => (
                    <TableRow key={c.id} className="hover:bg-muted/30">
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Avatar className="w-7 h-7">
                            <AvatarImage src={c.user?.avatar_url || undefined} />
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{c.user?.full_name?.charAt(0) || "?"}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-xs font-medium">{c.user?.full_name || "Unknown"}</p>
                            <p className="text-[10px] text-muted-foreground">@{c.user?.username || "?"}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[300px]">
                        <p className="text-xs line-clamp-2">{c.content}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <p className="text-xs truncate max-w-[150px] text-muted-foreground">{c.news?.caption || "Deleted"}</p>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-[10px] text-muted-foreground">
                        {new Date(c.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => deleteComment(c.id)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          {/* ===================== SETTINGS ===================== */}
          <TabsContent value="settings">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="border-border">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                      <Settings className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-headline text-xl">Quick Actions</h3>
                      <p className="text-sm text-muted-foreground">System-wide administrative actions</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => { if (window.confirm("Approve all pending news?")) bulkApproveAllPendingNews(); }}>
                      <CheckCircle className="w-4 h-4 mr-3 text-green-500" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Approve All Pending News</p>
                        <p className="text-[10px] text-muted-foreground">{stats.pendingNews} pending items</p>
                      </div>
                    </Button>
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => { if (window.confirm("Approve all pending channel posts?")) bulkApproveAllPendingChannelPosts(); }}>
                      <CheckCircle className="w-4 h-4 mr-3 text-green-500" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Approve All Pending Channel Posts</p>
                        <p className="text-[10px] text-muted-foreground">{stats.pendingChannelPosts} pending items</p>
                      </div>
                    </Button>
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => { fetchStats(); fetchUsers(); fetchNews(); fetchPayments(); fetchReferrals(); fetchAllComments(); fetchChannelPosts(); toast.success("All data refreshed"); }}>
                      <RefreshCw className="w-4 h-4 mr-3 text-blue-500" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Refresh All Data</p>
                        <p className="text-[10px] text-muted-foreground">Reload all tabs and statistics</p>
                      </div>
                    </Button>
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => exportCSV(users, "all-users")}>
                      <Download className="w-4 h-4 mr-3 text-accent" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Export All Users CSV</p>
                        <p className="text-[10px] text-muted-foreground">{stats.totalUsers} users</p>
                      </div>
                    </Button>
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => exportCSV(payments, "all-payments")}>
                      <Download className="w-4 h-4 mr-3 text-accent" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Export All Payments CSV</p>
                        <p className="text-[10px] text-muted-foreground">{payments.length} transactions</p>
                      </div>
                    </Button>
                    <Button variant="outline" className="w-full justify-start h-12" onClick={() => exportCSV(referrals, "all-referrals")}>
                      <Download className="w-4 h-4 mr-3 text-accent" />
                      <div className="text-left">
                        <p className="text-sm font-medium">Export All Referrals CSV</p>
                        <p className="text-[10px] text-muted-foreground">{referrals.length} referrals</p>
                      </div>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="border-border">
                <CardContent className="p-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-xl bg-accent/10 flex items-center justify-center">
                      <Database className="w-6 h-6 text-accent" />
                    </div>
                    <div>
                      <h3 className="font-headline text-xl">Platform Summary</h3>
                      <p className="text-sm text-muted-foreground">Current system status</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {[
                      { label: "Total Users", value: stats.totalUsers, icon: Users },
                      { label: "Free Users", value: stats.freeUsers, icon: Users },
                      { label: "Supporters (₹560/yr)", value: stats.supporters, icon: Heart },
                      { label: "Reporters (₹3000/yr)", value: stats.activeReporters, icon: Video },
                      { label: "Channels (₹3000/yr)", value: stats.totalChannels, icon: Tv },
                      { label: "Bureau Chiefs", value: stats.bureauChiefs, icon: Shield },
                      { label: "State Bureaus", value: stats.stateBureaus, icon: Globe },
                      { label: "Total Revenue", value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign },
                      { label: "Pending Payouts", value: `₹${stats.totalPendingPayouts.toLocaleString()}`, icon: Wallet },
                      { label: "Total News", value: stats.totalNews, icon: Video },
                      { label: "Total Channel Posts", value: stats.totalChannelPosts, icon: FileText },
                      { label: "Total Comments", value: stats.totalComments, icon: MessageSquare },
                    ].map((item, i) => (
                      <div key={i} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <div className="flex items-center gap-2">
                          <item.icon className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm">{item.label}</span>
                        </div>
                        <span className="text-sm font-bold font-headline">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

        </Tabs>
      </div>

      {/* ===================== USER DETAIL MODAL ===================== */}
      <Dialog open={userDetailOpen} onOpenChange={setUserDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] p-0">
          <ScrollArea className="max-h-[90vh]">
            {selectedUser && (
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <Avatar className="w-12 h-12 border-2 border-primary/30">
                      <AvatarImage src={selectedUser.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/10 text-primary font-headline">{selectedUser.full_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-lg font-headline">{selectedUser.full_name}</p>
                      <p className="text-sm text-muted-foreground font-normal">@{selectedUser.username}</p>
                    </div>
                    <span className={cn("px-3 py-1 rounded-full text-xs font-medium ml-auto", roleBadge(selectedUser.role))}>
                      {ROLE_LABELS[selectedUser.role] || selectedUser.role}
                    </span>
                  </DialogTitle>
                </DialogHeader>

                {/* Personal Info */}
                <div className="mt-4 grid grid-cols-2 gap-x-6">
                  <InfoRow icon={Mail} label="Email" value={selectedUser.email || "-"} />
                  <InfoRow icon={Phone} label="Phone" value={selectedUser.phone || "-"} />
                  <InfoRow icon={MapPin} label="Location" value={`${selectedUser.district ? selectedUser.district + ", " : ""}${selectedUser.state || "-"}`} />
                  <InfoRow icon={Calendar} label="Joined" value={new Date(selectedUser.created_at).toLocaleDateString()} />
                  {selectedUser.employment_id && <InfoRow icon={CreditCard} label="Employment ID" value={selectedUser.employment_id} />}
                  {selectedUser.referral_code && <InfoRow icon={Gift} label="Referral Code" value={selectedUser.referral_code} />}
                  {selectedUser.date_of_birth && <InfoRow icon={Calendar} label="Date of Birth" value={selectedUser.date_of_birth} />}
                  {selectedUser.qualification && <InfoRow icon={FileText} label="Qualification" value={selectedUser.qualification} />}
                  {selectedUser.aadhar_number && <InfoRow icon={Shield} label="Aadhar No." value={selectedUser.aadhar_number} />}
                  <InfoRow icon={Timer} label="Time on App (30d)" value={formatDuration(userTotalTime)} />
                  {referredByName && <InfoRow icon={Gift} label="Referred By" value={referredByName} />}
                </div>

                {/* Aadhar docs */}
                {(selectedUser.aadhar_front_url || selectedUser.aadhar_back_url) && (
                  <div className="mt-4">
                    <p className="text-xs text-muted-foreground mb-2">Aadhar Documents</p>
                    <div className="grid grid-cols-2 gap-3">
                      {selectedUser.aadhar_front_url && (
                        <a href={selectedUser.aadhar_front_url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-border overflow-hidden hover:border-primary/50 transition-colors">
                          <img src={selectedUser.aadhar_front_url} alt="Aadhar Front" className="w-full h-24 object-cover" />
                          <p className="text-[10px] text-center py-1 text-muted-foreground">Front</p>
                        </a>
                      )}
                      {selectedUser.aadhar_back_url && (
                        <a href={selectedUser.aadhar_back_url} target="_blank" rel="noopener noreferrer" className="block rounded-lg border border-border overflow-hidden hover:border-primary/50 transition-colors">
                          <img src={selectedUser.aadhar_back_url} alt="Aadhar Back" className="w-full h-24 object-cover" />
                          <p className="text-[10px] text-center py-1 text-muted-foreground">Back</p>
                        </a>
                      )}
                    </div>
                  </div>
                )}

                <Separator className="my-4" />

                {/* Stats Row */}
                <div className="grid grid-cols-5 gap-2 mb-4">
                  <Card className="border-border"><CardContent className="p-2 text-center">
                    <p className="text-lg font-headline">{userFollowers}</p>
                    <p className="text-[10px] text-muted-foreground">Followers</p>
                  </CardContent></Card>
                  <Card className="border-border"><CardContent className="p-2 text-center">
                    <p className="text-lg font-headline">{userFollowing}</p>
                    <p className="text-[10px] text-muted-foreground">Following</p>
                  </CardContent></Card>
                  <Card className="border-border"><CardContent className="p-2 text-center">
                    <p className="text-lg font-headline">₹{selectedUser.total_earnings || 0}</p>
                    <p className="text-[10px] text-muted-foreground">Earned</p>
                  </CardContent></Card>
                  <Card className="border-border"><CardContent className="p-2 text-center">
                    <p className="text-lg font-headline text-orange-500">₹{selectedUser.pending_payout || 0}</p>
                    <p className="text-[10px] text-muted-foreground">Pending</p>
                  </CardContent></Card>
                  <Card className="border-border"><CardContent className="p-2 text-center">
                    <p className="text-lg font-headline">{userNews.length}</p>
                    <p className="text-[10px] text-muted-foreground">Videos</p>
                  </CardContent></Card>
                </div>

                {/* Subscription Info */}
                <Card className="border-border mb-4">
                  <CardContent className="p-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><CreditCard className="w-4 h-4" /> Subscription</h4>
                    <div className="grid grid-cols-4 gap-4 text-xs">
                      <div><p className="text-muted-foreground">Type</p><p className="font-medium capitalize">{(selectedUser as any).subscription_type || "N/A"}</p></div>
                      <div><p className="text-muted-foreground">Yearly Fee</p><p className="font-medium">{selectedUser.yearly_fee_paid ? "✅ Paid" : "❌ Not Paid"}</p></div>
                      <div><p className="text-muted-foreground">Monthly Sub</p><p className="font-medium">{selectedUser.monthly_sub_active ? "✅ Active" : "❌ Inactive"}</p></div>
                      <div>
                        <p className="text-muted-foreground">Expires</p>
                        <p className={cn("font-medium", selectedUser.subscription_expires_at && new Date(selectedUser.subscription_expires_at) < new Date() ? "text-red-500" : "")}>
                          {selectedUser.subscription_expires_at ? new Date(selectedUser.subscription_expires_at).toLocaleDateString() : "-"}
                          {selectedUser.subscription_expires_at && new Date(selectedUser.subscription_expires_at) < new Date() && " (Expired)"}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* User's Videos */}
                {userNews.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><Video className="w-4 h-4" /> Videos ({userNews.length})</h4>
                    <div className="space-y-2 max-h-48 overflow-auto">
                      {userNews.map(n => (
                        <div key={n.id} className="flex items-center gap-3 p-2 rounded-lg border border-border hover:bg-muted/30 cursor-pointer" onClick={() => { setUserDetailOpen(false); setTimeout(() => openNewsDetail(n), 200); }}>
                          <div className="w-8 h-8 rounded bg-muted flex items-center justify-center shrink-0"><Play className="w-3 h-3 text-primary" /></div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">{n.caption}</p>
                            <p className="text-[10px] text-muted-foreground">{n.category} • {n.views || 0} views • {n.likes || 0} likes</p>
                          </div>
                          <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full capitalize", n.status === "approved" ? "bg-green-500/10 text-green-500" : n.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500")}>{n.status}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* User's Payments */}
                {userPayments.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><DollarSign className="w-4 h-4" /> Payments ({userPayments.length})</h4>
                    <div className="space-y-1 max-h-36 overflow-auto">
                      {userPayments.map(p => (
                        <div key={p.id} className="flex items-center justify-between p-2 rounded-lg border border-border text-xs">
                          <span className="capitalize">{p.payment_type.replace(/_/g, " ")}</span>
                          <span className="font-bold text-green-500">₹{Number(p.amount).toLocaleString()}</span>
                          <span className={cn("px-1.5 py-0.5 rounded-full capitalize text-[10px]", p.status === "completed" || p.status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500")}>{p.status}</span>
                          <span className="text-muted-foreground">{new Date(p.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* User's Referrals */}
                {userReferrals.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><Gift className="w-4 h-4" /> Referrals ({userReferrals.length})</h4>
                    <div className="space-y-1 max-h-36 overflow-auto">
                      {userReferrals.map((r: any) => (
                        <div key={r.id} className="flex items-center justify-between p-2 rounded-lg border border-border text-xs">
                          <span className="capitalize">{r.referral_type.replace(/_/g, " ")}</span>
                          <span>₹{r.referrer_commission + r.bureau_commission + r.state_bureau_commission}</span>
                          <span className={cn("px-1.5 py-0.5 rounded-full capitalize text-[10px]", r.status === "paid" ? "bg-green-500/10 text-green-500" : "bg-yellow-500/10 text-yellow-500")}>{r.status}</span>
                          <span className="text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 mt-4">
                  <Select value={selectedUser.role} onValueChange={(v) => { updateUserRole(selectedUser.id, v); setSelectedUser({ ...selectedUser, role: v }); }}>
                    <SelectTrigger className="w-32 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="paid">Supporter</SelectItem>
                      <SelectItem value="reporter">Reporter</SelectItem>
                      <SelectItem value="bureau">Bureau</SelectItem>
                      <SelectItem value="state_bureau">State Bureau</SelectItem>
                      <SelectItem value="channel">Channel</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={selectedUser.category || ""} onValueChange={(v) => { updateUserCategory(selectedUser.id, v); setSelectedUser({ ...selectedUser, category: v }); }}>
                    <SelectTrigger className="w-36 h-8 text-xs"><SelectValue placeholder="Set category" /></SelectTrigger>
                    <SelectContent>
                      {NEWS_CATEGORIES.map(cat => (
                        <SelectItem key={cat.value} value={cat.value}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {(selectedUser.pending_payout || 0) > 0 && (
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => { markPayout(selectedUser.id, selectedUser.pending_payout || 0); setUserDetailOpen(false); }}>
                      Mark Payout (₹{selectedUser.pending_payout})
                    </Button>
                  )}
                  {selectedUser.approval_status === "rejected" && (
                    <Button size="sm" variant="outline" className="text-green-500 border-green-500/30" onClick={() => { approveUser(selectedUser.id); setUserDetailOpen(false); }}>
                      <UserCheck className="w-3.5 h-3.5 mr-1.5" />Approve
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => { resetUserPayout(selectedUser.id); setUserDetailOpen(false); }}>
                    <RotateCcw className="w-3.5 h-3.5 mr-1.5" />Reset Earnings
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => { banUser(selectedUser.id); setUserDetailOpen(false); }}>
                    <Ban className="w-3.5 h-3.5 mr-1.5" />Ban
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => { if (window.confirm(`Permanently delete ${selectedUser.full_name}?`)) { deleteUser(selectedUser.id); setUserDetailOpen(false); } }}>
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete
                  </Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===================== NEWS DETAIL MODAL ===================== */}
      <Dialog open={newsDetailOpen} onOpenChange={setNewsDetailOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0">
          <ScrollArea className="max-h-[90vh]">
            {selectedNews && (
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="text-lg font-headline">{selectedNews.caption}</DialogTitle>
                </DialogHeader>

                {/* Video Player */}
                <div className="mt-4 rounded-xl overflow-hidden bg-black aspect-[9/16] max-h-[300px]">
                  <video src={selectedNews.video_url} controls className="w-full h-full object-contain" />
                </div>

                {/* Meta */}
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div><p className="text-muted-foreground">Reporter</p><p className="font-medium">{selectedNews.reporter?.full_name || "Unknown"}</p></div>
                  <div><p className="text-muted-foreground">Reporter Category</p><p className="font-medium capitalize">{selectedNews.reporter?.category || "-"}</p></div>
                  <div><p className="text-muted-foreground">Reporter Location</p><p className="font-medium">{selectedNews.reporter?.district ? `${selectedNews.reporter.district}, ` : ""}{selectedNews.reporter?.state || "-"}</p></div>
                  <div><p className="text-muted-foreground">News Category</p><p className="font-medium capitalize">{selectedNews.category}</p></div>
                  <div><p className="text-muted-foreground">News Location</p><p className="font-medium">{selectedNews.city ? `${selectedNews.city}, ` : ""}{selectedNews.state || "-"}</p></div>
                  <div><p className="text-muted-foreground">Date</p><p className="font-medium">{new Date(selectedNews.created_at).toLocaleString()}</p></div>
                  <div><p className="text-muted-foreground">Views / Likes</p><p className="font-medium">{selectedNews.views || 0} / {selectedNews.likes || 0}</p></div>
                  <div><p className="text-muted-foreground">Status</p>
                    <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                      selectedNews.status === "approved" ? "bg-green-500/10 text-green-500" : selectedNews.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                    )}>{selectedNews.status}</span>
                  </div>
                </div>

                {/* Boost Buttons */}
                <div className="mt-3 flex items-center gap-2">
                  <Button size="sm" variant="outline" className="text-blue-500 border-blue-500/30" onClick={() => boostViews(selectedNews.id)}>
                    <Eye className="w-3.5 h-3.5 mr-1.5" />+87 Views
                  </Button>
                  <Button size="sm" variant="outline" className="text-pink-500 border-pink-500/30" onClick={() => boostLikes(selectedNews.id)}>
                    <Heart className="w-3.5 h-3.5 mr-1.5" />+17 Likes
                  </Button>
                </div>

                {selectedNews.tags && selectedNews.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1">
                    {selectedNews.tags.map((t, i) => <span key={i} className="text-[10px] bg-muted px-2 py-0.5 rounded-full">#{t}</span>)}
                  </div>
                )}

                {/* Comments */}
                <Separator className="my-4" />
                <h4 className="text-sm font-medium mb-2 flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Comments ({newsComments.length})</h4>
                <div className="space-y-2 max-h-48 overflow-auto">
                  {newsComments.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">No comments</p>
                  ) : newsComments.map((c: any) => (
                    <div key={c.id} className="p-2 rounded-lg border border-border">
                      <div className="flex items-center gap-2 mb-1">
                        <Avatar className="w-5 h-5"><AvatarFallback className="text-[8px]">{c.user?.full_name?.charAt(0) || "?"}</AvatarFallback></Avatar>
                        <span className="text-[10px] font-medium">{c.user?.full_name || "Unknown"}</span>
                        <span className="text-[10px] text-muted-foreground ml-auto">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <p className="text-xs text-foreground">{c.content}</p>
                    </div>
                  ))}
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-4">
                  {selectedNews.status === "pending" && (
                    <>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => { approveNews(selectedNews.id); setNewsDetailOpen(false); }}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />Approve
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-500 border-red-500/30" onClick={() => { rejectNews(selectedNews.id); setNewsDetailOpen(false); }}>
                        <XCircle className="w-3.5 h-3.5 mr-1.5" />Reject
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="outline" onClick={() => { toggleFeatured(selectedNews.id, !!selectedNews.is_featured); setNewsDetailOpen(false); }}>
                    <Star className={cn("w-3.5 h-3.5 mr-1.5", selectedNews.is_featured ? "text-yellow-500 fill-yellow-500" : "")} />
                    {selectedNews.is_featured ? "Unfeature" : "Feature"}
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => { deleteNews(selectedNews.id); setNewsDetailOpen(false); }}>
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete
                  </Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===================== CHANNEL POST DETAIL MODAL ===================== */}
      <Dialog open={channelPostDetailOpen} onOpenChange={setChannelPostDetailOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0">
          <ScrollArea className="max-h-[90vh]">
            {selectedChannelPost && (
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="text-lg font-headline">{selectedChannelPost.title}</DialogTitle>
                </DialogHeader>

                {selectedChannelPost.post_type === "video" && selectedChannelPost.video_url && (
                  <div className="mt-4 rounded-xl overflow-hidden bg-black aspect-video max-h-[300px]">
                    <video src={selectedChannelPost.video_url} controls className="w-full h-full object-contain" />
                  </div>
                )}
                {selectedChannelPost.post_type === "image" && selectedChannelPost.image_urls?.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {selectedChannelPost.image_urls.map((url: string, i: number) => (
                      <img key={i} src={url} alt="" className="rounded-lg w-full aspect-square object-cover" />
                    ))}
                  </div>
                )}
                {selectedChannelPost.post_type === "text" && selectedChannelPost.content && (
                  <div className="mt-4 p-4 rounded-xl bg-muted text-sm whitespace-pre-wrap">{selectedChannelPost.content}</div>
                )}

                {selectedChannelPost.description && (
                  <p className="mt-3 text-sm text-muted-foreground">{selectedChannelPost.description}</p>
                )}

                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div><p className="text-muted-foreground">Channel</p><p className="font-medium">{selectedChannelPost.channel?.full_name || "Unknown"}</p></div>
                  <div><p className="text-muted-foreground">Type</p><p className="font-medium capitalize">{selectedChannelPost.post_type}</p></div>
                  <div><p className="text-muted-foreground">Views / Likes</p><p className="font-medium">{selectedChannelPost.views || 0} / {selectedChannelPost.likes || 0}</p></div>
                  <div><p className="text-muted-foreground">Status</p>
                    <span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full",
                      selectedChannelPost.status === "approved" ? "bg-green-500/10 text-green-500" : selectedChannelPost.status === "pending" ? "bg-yellow-500/10 text-yellow-500" : "bg-red-500/10 text-red-500"
                    )}>{selectedChannelPost.status}</span>
                  </div>
                  <div><p className="text-muted-foreground">Date</p><p className="font-medium">{new Date(selectedChannelPost.created_at).toLocaleString()}</p></div>
                </div>

                <div className="mt-3 flex items-center gap-2">
                  <Button size="sm" variant="outline" className="text-blue-500 border-blue-500/30" onClick={() => boostChannelPostViews(selectedChannelPost.id)}>
                    <Eye className="w-3.5 h-3.5 mr-1.5" />+87 Views
                  </Button>
                  <Button size="sm" variant="outline" className="text-pink-500 border-pink-500/30" onClick={() => boostChannelPostLikes(selectedChannelPost.id)}>
                    <Heart className="w-3.5 h-3.5 mr-1.5" />+17 Likes
                  </Button>
                </div>

                <div className="flex gap-2 mt-4">
                  {selectedChannelPost.status === "pending" && (
                    <>
                      <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => { approveChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}>
                        <CheckCircle className="w-3.5 h-3.5 mr-1.5" />Approve
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-500 border-red-500/30" onClick={() => { rejectChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}>
                        <XCircle className="w-3.5 h-3.5 mr-1.5" />Reject
                      </Button>
                    </>
                  )}
                  <Button size="sm" variant="destructive" onClick={() => { deleteChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}>
                    <Trash2 className="w-3.5 h-3.5 mr-1.5" />Delete
                  </Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
