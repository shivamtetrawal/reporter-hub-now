import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users, Video, DollarSign, Search, CheckCircle, XCircle, Shield, UserPlus, Crown,
  Download, Clock, BarChart3, Bell, Send, Trash2, Ban, Eye, RefreshCw,
  TrendingUp, Activity, MessageSquare, Star, AlertTriangle, FileText, Heart,
  Gift, Megaphone, Wallet, ChevronLeft, Play, Calendar, MapPin, Phone,
  Mail, CreditCard, ExternalLink, Copy, X, ArrowLeft, Timer, Tv, Image,
  Settings, UserCheck, UserX, Database, Globe, Lock, Unlock, RotateCcw,
  Upload, Camera, ImageIcon, LayoutDashboard, Menu, ChevronRight, Headphones, Film, Megaphone as MegaphoneIcon
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ROLE_LABELS, NEWS_CATEGORIES } from "@/lib/constants";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from "recharts";

// --- Types ---
interface UserProfile {
  id: string; full_name: string; username: string; email: string | null; role: string;
  state: string | null; district: string | null; category: string | null; avatar_url: string | null;
  approval_status: string | null; created_at: string; total_earnings: number | null;
  pending_payout: number | null; referral_code: string | null; employment_id: string | null;
  phone: string | null; aadhar_number: string | null; aadhar_front_url: string | null;
  aadhar_back_url: string | null; qualification: string | null; date_of_birth: string | null;
  yearly_fee_paid: boolean | null; subscription_expires_at: string | null;
  monthly_sub_active: boolean | null; referred_by: string | null; subscription_type: string | null;
  is_banned?: boolean | null; ban_reason?: string | null; banned_until?: string | null;
}
interface NewsItem {
  id: string; caption: string; category: string; status: string | null; created_at: string;
  views: number | null; likes: number | null; is_featured: boolean | null; with_ad: boolean | null;
  video_url: string; thumbnail_url: string | null; state: string | null; city: string | null;
  tags: string[] | null; reporter_id: string;
  reporter: { full_name: string; username: string; category: string | null; state: string | null; district: string | null } | null;
}
interface Payment {
  id: string; amount: number; payment_type: string; status: string | null; created_at: string;
  razorpay_payment_id: string | null; razorpay_order_id: string | null; user_id: string;
  user: { full_name: string; username: string } | null;
}

const CHART_COLORS = ["hsl(0 100% 50%)", "hsl(210 70% 50%)", "hsl(270 70% 50%)", "hsl(45 93% 47%)", "hsl(142 71% 45%)", "hsl(30 90% 50%)"];

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

// --- Sidebar Nav Item ---
function SidebarItem({ icon: Icon, label, value, active, onClick, badge }: {
  icon: any; label: string; value: string; active: boolean; onClick: () => void; badge?: number;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all group",
        active ? "bg-[hsl(0,0%,20%)] text-white" : "text-[hsl(0,0%,64%)] hover:bg-[hsl(0,0%,15%)] hover:text-white"
      )}
    >
      <Icon className={cn("w-5 h-5 shrink-0", active && "text-[hsl(var(--yt-red))]")} />
      <span className="flex-1 text-left truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="ml-auto text-[10px] bg-[hsl(var(--yt-red))] text-white rounded-full px-1.5 py-0.5 font-medium">{badge}</span>
      )}
    </button>
  );
}

// --- Channel Subscribers Sub-component ---
function ChannelSubscribersSection({ users }: { users: UserProfile[] }) {
  const [channelSubs, setChannelSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const channels = users.filter(u => u.role === "channel");

  const fetchSubs = async (channelId: string) => {
    if (expanded === channelId) { setExpanded(null); return; }
    setLoading(true);
    const { data } = await supabase.from("channel_subscriptions").select("subscriber_id, created_at").eq("channel_id", channelId);
    if (data && data.length > 0) {
      const subIds = data.map(s => s.subscriber_id);
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", subIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setChannelSubs(data.map(s => ({ ...s, profile: profileMap.get(s.subscriber_id) })));
    } else { setChannelSubs([]); }
    setExpanded(channelId); setLoading(false);
  };

  if (channels.length === 0) return null;
  return (
    <div className="mt-4 rounded-xl border border-[hsl(0,0%,20%)] bg-[hsl(0,0%,10%)] p-4">
      <h4 className="text-sm font-medium mb-3 flex items-center gap-2 text-white"><Users className="w-4 h-4 text-blue-400" /> Channel Subscribers Detail</h4>
      <div className="space-y-2">
        {channels.map(ch => (
          <div key={ch.id}>
            <div className="flex items-center gap-3 p-2 rounded-lg border border-[hsl(0,0%,20%)] hover:bg-[hsl(0,0%,15%)] cursor-pointer" onClick={() => fetchSubs(ch.id)}>
              <Avatar className="w-8 h-8"><AvatarImage src={ch.avatar_url || undefined} /><AvatarFallback className="text-[10px] bg-[hsl(var(--yt-red))]/10 text-[hsl(var(--yt-red))]">{ch.full_name[0]}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0"><p className="text-sm font-medium text-white">{ch.full_name}</p><p className="text-[10px] text-[hsl(0,0%,60%)]">@{ch.username}</p></div>
              <span className="text-xs text-[hsl(0,0%,60%)]">{expanded === ch.id ? "▲" : "▼"}</span>
            </div>
            {expanded === ch.id && (
              <div className="ml-11 mt-1 mb-2 space-y-1">
                {loading ? <p className="text-xs text-[hsl(0,0%,50%)] py-2">Loading...</p> : channelSubs.length === 0 ? <p className="text-xs text-[hsl(0,0%,50%)] py-2">No subscribers</p> : (
                  <>{channelSubs.map((sub, i) => (
                    <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-[hsl(0,0%,12%)] text-xs text-[hsl(0,0%,80%)]">
                      <Avatar className="w-5 h-5"><AvatarFallback className="text-[8px]">{sub.profile?.full_name?.[0] || "?"}</AvatarFallback></Avatar>
                      <span className="font-medium text-white">{sub.profile?.full_name || "Unknown"}</span>
                      <span className="text-[hsl(0,0%,50%)]">@{sub.profile?.username || "?"}</span>
                      <span className="text-[10px] text-[hsl(0,0%,50%)] ml-auto">{new Date(sub.created_at).toLocaleDateString()}</span>
                    </div>
                  ))}</>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Reporter Followers Sub-component ---
function ReporterFollowersSection({ users }: { users: UserProfile[] }) {
  const [followers, setFollowers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [followerCounts, setFollowerCounts] = useState<Map<string, number>>(new Map());
  const reporters = users.filter(u => ["reporter", "bureau", "state_bureau", "channel"].includes(u.role));

  useEffect(() => {
    const fetchCounts = async () => {
      if (reporters.length === 0) return;
      const { data } = await supabase.from("follows").select("following_id").in("following_id", reporters.map(r => r.id));
      const counts = new Map<string, number>();
      (data || []).forEach(f => counts.set(f.following_id, (counts.get(f.following_id) || 0) + 1));
      setFollowerCounts(counts);
    };
    fetchCounts();
  }, [users]);

  const fetchFollowers = async (userId: string) => {
    if (expanded === userId) { setExpanded(null); return; }
    setLoading(true);
    const { data } = await supabase.from("follows").select("follower_id, created_at").eq("following_id", userId);
    if (data && data.length > 0) {
      const fIds = data.map(f => f.follower_id);
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", fIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setFollowers(data.map(f => ({ ...f, profile: profileMap.get(f.follower_id) })));
    } else { setFollowers([]); }
    setExpanded(userId); setLoading(false);
  };

  const sorted = [...reporters].sort((a, b) => (followerCounts.get(b.id) || 0) - (followerCounts.get(a.id) || 0));
  if (sorted.length === 0) return null;

  return (
    <div className="mt-4 rounded-xl border border-[hsl(0,0%,20%)] bg-[hsl(0,0%,10%)] p-4">
      <h4 className="text-sm font-medium mb-3 flex items-center gap-2 text-white"><UserPlus className="w-4 h-4 text-blue-400" /> Reporter / Channel Followers</h4>
      <div className="space-y-2 max-h-[400px] overflow-auto">
        {sorted.map(rep => (
          <div key={rep.id}>
            <div className="flex items-center gap-3 p-2 rounded-lg border border-[hsl(0,0%,20%)] hover:bg-[hsl(0,0%,15%)] cursor-pointer" onClick={() => fetchFollowers(rep.id)}>
              <Avatar className="w-8 h-8"><AvatarImage src={rep.avatar_url || undefined} /><AvatarFallback className="text-[10px] bg-[hsl(var(--yt-red))]/10 text-[hsl(var(--yt-red))]">{rep.full_name[0]}</AvatarFallback></Avatar>
              <div className="flex-1 min-w-0"><p className="text-sm font-medium text-white">{rep.full_name}</p><p className="text-[10px] text-[hsl(0,0%,60%)]">@{rep.username} • {ROLE_LABELS[rep.role] || rep.role}</p></div>
              <span className="text-xs font-medium text-[hsl(var(--yt-red))]">{followerCounts.get(rep.id) || 0}</span>
              <span className="text-xs text-[hsl(0,0%,60%)]">{expanded === rep.id ? "▲" : "▼"}</span>
            </div>
            {expanded === rep.id && (
              <div className="ml-11 mt-1 mb-2 space-y-1">
                {loading ? <p className="text-xs text-[hsl(0,0%,50%)] py-2">Loading...</p> : followers.length === 0 ? <p className="text-xs text-[hsl(0,0%,50%)] py-2">No followers</p> : (
                  <>{followers.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 p-1.5 rounded bg-[hsl(0,0%,12%)] text-xs text-[hsl(0,0%,80%)]">
                      <Avatar className="w-5 h-5"><AvatarFallback className="text-[8px]">{f.profile?.full_name?.[0] || "?"}</AvatarFallback></Avatar>
                      <span className="font-medium text-white">{f.profile?.full_name || "Unknown"}</span>
                      <span className="text-[hsl(0,0%,50%)]">@{f.profile?.username || "?"}</span>
                    </div>
                  ))}</>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ===========================
// MAIN ADMIN PANEL
// ===========================
export default function AdminPanel() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(window.innerWidth >= 768);
  const [activeTab, setActiveTab] = useState("overview");

  // Data states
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

  // Referrals
  const [referrals, setReferrals] = useState<any[]>([]);
  const [referralsLoading, setReferralsLoading] = useState(true);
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

  // Custom boost inputs
  const [newsBoostViews, setNewsBoostViews] = useState<Record<string, string>>({});
  const [newsBoostLikes, setNewsBoostLikes] = useState<Record<string, string>>({});
  const [chBoostViews, setChBoostViews] = useState<Record<string, string>>({});
  const [chBoostLikes, setChBoostLikes] = useState<Record<string, string>>({});

  // User activity
  const [userActivityMap, setUserActivityMap] = useState<Map<string, number>>(new Map());

  // Channel posts
  const [channelPosts, setChannelPosts] = useState<any[]>([]);
  const [channelPostsLoading, setChannelPostsLoading] = useState(true);
  const [channelPostStatus, setChannelPostStatus] = useState("all");
  const [channelPostSearch, setChannelPostSearch] = useState("");
  const [selectedChannelPost, setSelectedChannelPost] = useState<any>(null);
  const [channelPostDetailOpen, setChannelPostDetailOpen] = useState(false);

  // Reels
  const [reelsList, setReelsList] = useState<any[]>([]);
  const [reelsLoading, setReelsLoading] = useState(true);
  const [reelsStatus, setReelsStatus] = useState("all");
  const [reelsSearch, setReelsSearch] = useState("");
  const [reelBoostViews, setReelBoostViews] = useState<Record<string, string>>({});
  const [reelBoostLikes, setReelBoostLikes] = useState<Record<string, string>>({});
  const [selectedReel, setSelectedReel] = useState<any>(null);
  const [reelDetailOpen, setReelDetailOpen] = useState(false);

  // Comments
  const [allComments, setAllComments] = useState<any[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentSearch, setCommentSearch] = useState("");

  // Manual payment/payout
  const [manualPaymentUserId, setManualPaymentUserId] = useState("");
  const [manualPaymentAmount, setManualPaymentAmount] = useState("");
  const [manualPaymentType, setManualPaymentType] = useState("subscription_paid");
  const [manualPayoutUserId, setManualPayoutUserId] = useState("");
  const [manualPayoutAmount, setManualPayoutAmount] = useState("");

  // Avatar upload
  const [avatarUploading, setAvatarUploading] = useState<string | null>(null);

  // Audit logs
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLogsLoading, setAuditLogsLoading] = useState(true);

  // Ban dialog
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [banTargetUser, setBanTargetUser] = useState<UserProfile | null>(null);
  const [banReason, setBanReason] = useState("");
  const [banDuration, setBanDuration] = useState("permanent");

  // Bulk selection
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(new Set());
  const [bulkRoleValue, setBulkRoleValue] = useState("");

  // Date range filters
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  // Moderation rejection reason
  const [rejectionReason, setRejectionReason] = useState("");
  const [moderationSelected, setModerationSelected] = useState<Set<string>>(new Set());

  // Ads management
  const [adsList, setAdsList] = useState<any[]>([]);
  const [adsLoading, setAdsLoading] = useState(true);
  const [adForm, setAdForm] = useState({ title: "", description: "", image_url: "", video_url: "", target_url: "", cta_label: "Learn More", placement: ["feed"], audience_type: "free_only", is_free_users_only: true, active: true, ad_format: "landscape" });
  const [adEditId, setAdEditId] = useState<string | null>(null);
  const [adImageUploading, setAdImageUploading] = useState(false);
  const [adVideoUploading, setAdVideoUploading] = useState(false);
  const [interstitialFrequency, setInterstitialFrequency] = useState("3");

  // Ad analytics
  const [adAnalytics, setAdAnalytics] = useState<{ ad_title: string; impressions: number; clicks: number; ctr: number }[]>([]);

  // Support chat
  const [chatUsers, setChatUsers] = useState<any[]>([]);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [activeChatUser, setActiveChatUser] = useState<string | null>(null);
  const [chatReply, setChatReply] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const chatScrollRef = useRef<HTMLDivElement>(null);

  const isAdmin = profile?.role === "admin";

  // ========== FETCHERS ==========
  const fetchStats = async () => {
    const today = new Date(); today.setHours(0, 0, 0, 0);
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
      totalUsers: usersRes.count || 0, totalNews: newsRes.count || 0,
      totalRevenue: paymentsRes.data?.reduce((sum, p) => sum + Number(p.amount), 0) || 0,
      activeReporters: reportersRes.count || 0, pendingNews: pendingRes.count || 0,
      todaySignups: todayRes.count || 0, totalViews, freeUsers: freeRes.count || 0,
      supporters: supportersRes.count || 0, bureauChiefs: bureauRes.count || 0,
      stateBureaus: stateBureauRes.count || 0, approvedNews: approvedRes.count || 0,
      rejectedNews: rejectedRes.count || 0, totalLikes: likesRes.count || 0,
      totalComments: commentsRes.count || 0, adBoostNews: adBoostRes.count || 0,
      totalPendingPayouts: totalPending, totalFollows: followsRes.count || 0,
      totalChannels: channelsRes.count || 0, totalChannelPosts: channelPostsRes.count || 0,
      pendingChannelPosts: pendingChPostsRes.count || 0,
      totalChannelSubscriptions: chSubsRes.count || 0,
    });
  };

  const fetchTopReporters = async () => {
    const { data } = await supabase.from("profiles").select("full_name, total_earnings, pending_payout").in("role", ["reporter", "bureau", "state_bureau"] as any[]).order("pending_payout", { ascending: false }).limit(10);
    setTopReporters((data || []).map(r => ({ name: r.full_name.length > 12 ? r.full_name.slice(0, 12) + "…" : r.full_name, likes: Number(r.total_earnings || 0), payout: Number(r.pending_payout || 0) })));
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    let query = supabase.from("profiles").select("*").order("created_at", { ascending: false });
    if (roleFilter !== "all") query = query.eq("role", roleFilter as any);
    const { data } = await query;
    setUsers(data || []); setUsersLoading(false);
  };

  const fetchUserActivity = async () => {
    const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const { data } = await supabase.from("user_activity").select("user_id, session_start, session_end").gte("session_start", thirtyDaysAgo.toISOString()) as any;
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
    let query = supabase.from("news").select(`id, caption, category, status, created_at, views, likes, is_featured, with_ad, video_url, thumbnail_url, state, city, tags, reporter_id, reporter:profiles!news_reporter_id_fkey(full_name, username, category, state, district)`).order("created_at", { ascending: false }).limit(200);
    if (newsStatus !== "all") query = query.eq("status", newsStatus as any);
    const { data } = await query;
    setNewsList((data || []).map(item => ({ ...item, reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter })) as any[]);
    setNewsLoading(false);
  };

  const fetchPayments = async () => {
    setPaymentsLoading(true);
    const { data } = await supabase.from("payments").select(`id, amount, payment_type, status, created_at, razorpay_payment_id, razorpay_order_id, user_id, user:profiles!payments_user_id_fkey(full_name, username)`).order("created_at", { ascending: false }).limit(200);
    setPayments((data || []).map(item => ({ ...item, user: Array.isArray(item.user) ? item.user[0] : item.user })) as any[]);
    setPaymentsLoading(false);
  };

  const fetchReferrals = async () => {
    setReferralsLoading(true);
    const { data } = await supabase.from("referral_tracking").select("*").order("created_at", { ascending: false }).limit(200);
    if (data && data.length > 0) {
      const userIds = new Set<string>();
      data.forEach((r: any) => { userIds.add(r.referrer_id); userIds.add(r.referred_user_id); if (r.bureau_id) userIds.add(r.bureau_id); if (r.state_bureau_id) userIds.add(r.state_bureau_id); });
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, role, referral_code").in("id", Array.from(userIds));
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setReferrals(data.map((r: any) => ({ ...r, referrer: profileMap.get(r.referrer_id), referred: profileMap.get(r.referred_user_id), bureau: r.bureau_id ? profileMap.get(r.bureau_id) : null, state_bureau: r.state_bureau_id ? profileMap.get(r.state_bureau_id) : null })));
    } else { setReferrals([]); }
    setReferralsLoading(false);
  };

  const fetchBroadcastHistory = async () => {
    const { data } = await supabase.from("notifications").select("id, title, message, created_at, type").eq("type", "broadcast").order("created_at", { ascending: false }).limit(100);
    const grouped: any[] = []; const seen = new Set<string>();
    (data || []).forEach((n: any) => {
      const key = n.title + "|" + n.created_at.slice(0, 16);
      if (!seen.has(key)) { seen.add(key); grouped.push({ ...n, count: (data || []).filter((d: any) => d.title === n.title && d.created_at.slice(0, 16) === n.created_at.slice(0, 16)).length }); }
    });
    setBroadcastHistory(grouped);
  };

  const fetchChannelPosts = async () => {
    setChannelPostsLoading(true);
    let query = supabase.from("channel_posts").select(`id, channel_id, post_type, title, description, video_url, image_urls, content, thumbnail_url, views, likes, status, created_at, tags, channel:profiles!channel_posts_channel_id_fkey(full_name, username, avatar_url, state, district)`).order("created_at", { ascending: false }).limit(200);
    if (channelPostStatus !== "all") query = query.eq("status", channelPostStatus as any);
    const { data } = await query;
    setChannelPosts((data || []).map(item => ({ ...item, channel: Array.isArray(item.channel) ? item.channel[0] : item.channel })));
    setChannelPostsLoading(false);
  };

  const fetchReels = async () => {
    setReelsLoading(true);
    let query = supabase.from("reels").select(`id, title, description, video_url, thumbnail_url, views, likes, status, created_at, tags, user_id, user:profiles!reels_user_id_fkey(full_name, username, avatar_url, role)`).order("created_at", { ascending: false }).limit(200);
    if (reelsStatus !== "all") query = query.eq("status", reelsStatus as any);
    const { data } = await query;
    setReelsList((data || []).map(item => ({ ...item, user: Array.isArray(item.user) ? item.user[0] : item.user })));
    setReelsLoading(false);
  };

  const fetchAllComments = async () => {
    setCommentsLoading(true);
    const { data } = await supabase.from("comments").select(`id, content, created_at, user_id, news_id`).order("created_at", { ascending: false }).limit(500);
    if (data && data.length > 0) {
      const userIds = [...new Set(data.map(c => c.user_id))]; const newsIds = [...new Set(data.map(c => c.news_id))];
      const [usersRes, newsRes] = await Promise.all([supabase.from("profiles").select("id, full_name, username, avatar_url").in("id", userIds), supabase.from("news").select("id, caption").in("id", newsIds)]);
      const userMap = new Map((usersRes.data || []).map(u => [u.id, u])); const newsMap = new Map((newsRes.data || []).map(n => [n.id, n]));
      setAllComments(data.map(c => ({ ...c, user: userMap.get(c.user_id), news: newsMap.get(c.news_id) })));
    } else { setAllComments([]); }
    setCommentsLoading(false);
  };

  // ========== ACTIONS ==========
  const updateUserRole = async (userId: string, newRole: string) => {
    const { error } = await supabase.from("profiles").update({ role: newRole as any }).eq("id", userId);
    if (error) { toast.error("Failed"); return; }
    await logAudit("role_change", "user", userId, { new_role: newRole });
    toast.success("Role updated"); fetchUsers(); fetchStats();
  };
  const updateUserCategory = async (userId: string, newCategory: string) => {
    const { error } = await supabase.from("profiles").update({ category: newCategory as any }).eq("id", userId);
    if (error) { toast.error("Failed"); return; } toast.success("Category updated"); fetchUsers();
  };
  const deleteComment = async (commentId: string) => {
    const { error } = await supabase.from("comments").delete().eq("id", commentId);
    if (error) { toast.error("Failed"); return; } toast.success("Comment deleted"); setAllComments(prev => prev.filter(c => c.id !== commentId));
    await logAudit("delete_comment", "comment", commentId, {});
  };
  const deleteUser = async (userId: string) => {
    await Promise.all([supabase.from("news_likes").delete().eq("user_id", userId), supabase.from("comments").delete().eq("user_id", userId), supabase.from("follows").delete().eq("follower_id", userId), supabase.from("follows").delete().eq("following_id", userId), supabase.from("notifications").delete().eq("user_id", userId), supabase.from("channel_post_likes").delete().eq("user_id", userId), supabase.from("channel_subscriptions").delete().eq("subscriber_id", userId)]);
    const { error } = await supabase.from("profiles").delete().eq("id", userId);
    if (error) { toast.error("Cannot delete: " + error.message); return; }
    await logAudit("delete_user", "user", userId, {});
    toast.success("User removed"); fetchUsers(); fetchStats();
  };
  const approveUser = async (userId: string) => { await supabase.from("profiles").update({ approval_status: "approved" as any }).eq("id", userId); await logAudit("approve_user", "user", userId, {}); toast.success("Approved"); fetchUsers(); };
  const resetUserPayout = async (userId: string) => { await supabase.from("profiles").update({ pending_payout: 0, total_earnings: 0 } as any).eq("id", userId); await logAudit("reset_payout", "user", userId, {}); toast.success("Reset"); fetchUsers(); fetchStats(); };
  const bulkApproveAllPendingNews = async () => { await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("status", "pending" as any); await logAudit("bulk_approve", "news", "all_pending", {}); toast.success("All approved"); fetchNews(); fetchStats(); };
  const bulkApproveAllPendingChannelPosts = async () => { await supabase.from("channel_posts").update({ status: "approved" as any, approved_by: profile?.id } as any).eq("status", "pending" as any); await logAudit("bulk_approve", "channel_posts", "all_pending", {}); toast.success("All approved"); fetchChannelPosts(); fetchStats(); };
  const approveChannelPost = async (postId: string) => { await supabase.from("channel_posts").update({ status: "approved" as any, approved_by: profile?.id } as any).eq("id", postId); await logAudit("approve", "channel_post", postId, {}); toast.success("Approved"); fetchChannelPosts(); fetchStats(); };
  const rejectChannelPost = async (postId: string) => { await supabase.from("channel_posts").update({ status: "rejected" as any } as any).eq("id", postId); await logAudit("reject", "channel_post", postId, {}); toast.success("Rejected"); fetchChannelPosts(); fetchStats(); };
  const deleteChannelPost = async (postId: string) => { await supabase.from("channel_posts").delete().eq("id", postId); await logAudit("delete", "channel_post", postId, {}); toast.success("Deleted"); fetchChannelPosts(); fetchStats(); };
  // Reels actions
  const approveReel = async (reelId: string) => { await supabase.from("reels").update({ status: "approved" as any }).eq("id", reelId); await logAudit("approve", "reel", reelId, {}); toast.success("Approved"); fetchReels(); };
  const rejectReel = async (reelId: string) => { await supabase.from("reels").update({ status: "rejected" as any }).eq("id", reelId); await logAudit("reject", "reel", reelId, {}); toast.success("Rejected"); fetchReels(); };
  const deleteReel = async (reelId: string) => { await supabase.from("reels").delete().eq("id", reelId); await logAudit("delete", "reel", reelId, {}); toast.success("Deleted"); fetchReels(); };
  const bulkApproveAllPendingReels = async () => { await supabase.from("reels").update({ status: "approved" as any }).eq("status", "pending" as any); await logAudit("bulk_approve", "reels", "all_pending", {}); toast.success("All approved"); fetchReels(); };
  const boostReelViews = async (reelId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const reel = reelsList.find(r => r.id === reelId);
    await supabase.from("reels").update({ views: (reel?.views || 0) + amount }).eq("id", reelId);
    toast.success(`+${amount} views`);
    setReelsList(prev => prev.map(r => r.id === reelId ? { ...r, views: (r.views || 0) + amount } : r));
    if (selectedReel?.id === reelId) setSelectedReel((prev: any) => prev ? { ...prev, views: (prev.views || 0) + amount } : prev);
    setReelBoostViews(prev => ({ ...prev, [reelId]: "" }));
  };
  const boostReelLikes = async (reelId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const reel = reelsList.find(r => r.id === reelId);
    await supabase.from("reels").update({ likes: (reel?.likes || 0) + amount }).eq("id", reelId);
    toast.success(`+${amount} likes`);
    setReelsList(prev => prev.map(r => r.id === reelId ? { ...r, likes: (r.likes || 0) + amount } : r));
    if (selectedReel?.id === reelId) setSelectedReel((prev: any) => prev ? { ...prev, likes: (prev.likes || 0) + amount } : prev);
    setReelBoostLikes(prev => ({ ...prev, [reelId]: "" }));
  };
  const approveNews = async (newsId: string) => { await supabase.from("news").update({ status: "approved" as any, bureau_approved: true }).eq("id", newsId); await logAudit("approve", "news", newsId, {}); toast.success("Approved"); fetchNews(); fetchStats(); };
  const rejectNews = async (newsId: string) => { await supabase.from("news").update({ status: "rejected" as any }).eq("id", newsId); await logAudit("reject", "news", newsId, {}); toast.success("Rejected"); fetchNews(); fetchStats(); };
  const toggleFeatured = async (newsId: string, current: boolean) => { await supabase.from("news").update({ is_featured: !current }).eq("id", newsId); await logAudit("toggle_featured", "news", newsId, { featured: !current }); toast.success(current ? "Unfeatured" : "Featured"); fetchNews(); };
  const deleteNews = async (newsId: string) => { await supabase.from("news").delete().eq("id", newsId); await logAudit("delete", "news", newsId, {}); toast.success("Deleted"); fetchNews(); fetchStats(); };
  const banUser = async (userId: string) => { await supabase.from("profiles").update({ approval_status: "rejected" as any }).eq("id", userId); toast.success("Banned"); fetchUsers(); };
  const markPayout = async (userId: string, amount: number) => { await supabase.from("profiles").update({ pending_payout: 0 } as any).eq("id", userId); toast.success(`₹${amount} payout marked`); fetchUsers(); fetchStats(); };

  // Custom boost functions
  const boostViews = async (newsId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const news = newsList.find(n => n.id === newsId);
    await supabase.from("news").update({ views: (news?.views || 0) + amount }).eq("id", newsId);
    toast.success(`+${amount} views`);
    setNewsList(prev => prev.map(n => n.id === newsId ? { ...n, views: (n.views || 0) + amount } : n));
    if (selectedNews?.id === newsId) setSelectedNews(prev => prev ? { ...prev, views: (prev.views || 0) + amount } : prev);
    setNewsBoostViews(prev => ({ ...prev, [newsId]: "" }));
  };
  const boostLikes = async (newsId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const news = newsList.find(n => n.id === newsId);
    await supabase.from("news").update({ likes: (news?.likes || 0) + amount }).eq("id", newsId);
    toast.success(`+${amount} likes`);
    setNewsList(prev => prev.map(n => n.id === newsId ? { ...n, likes: (n.likes || 0) + amount } : n));
    if (selectedNews?.id === newsId) setSelectedNews(prev => prev ? { ...prev, likes: (prev.likes || 0) + amount } : prev);
    setNewsBoostLikes(prev => ({ ...prev, [newsId]: "" }));
  };
  const boostChannelPostViews = async (postId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const post = channelPosts.find(p => p.id === postId);
    await supabase.from("channel_posts").update({ views: (post?.views || 0) + amount } as any).eq("id", postId);
    toast.success(`+${amount} views`);
    setChannelPosts(prev => prev.map(p => p.id === postId ? { ...p, views: (p.views || 0) + amount } : p));
    setChBoostViews(prev => ({ ...prev, [postId]: "" }));
  };
  const boostChannelPostLikes = async (postId: string, amount: number) => {
    if (!amount || amount <= 0) { toast.error("Enter a valid number"); return; }
    const post = channelPosts.find(p => p.id === postId);
    await supabase.from("channel_posts").update({ likes: (post?.likes || 0) + amount } as any).eq("id", postId);
    toast.success(`+${amount} likes`);
    setChannelPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: (p.likes || 0) + amount } : p));
    setChBoostLikes(prev => ({ ...prev, [postId]: "" }));
  };

  // Avatar upload for any user
  const uploadAvatar = async (userId: string, file: File) => {
    setAvatarUploading(userId);
    const ext = file.name.split('.').pop();
    const path = `avatars/${userId}.${ext}`;
    const { error: uploadError } = await supabase.storage.from("news-videos").upload(path, file, { upsert: true });
    if (uploadError) { toast.error("Upload failed"); setAvatarUploading(null); return; }
    const { data: { publicUrl } } = supabase.storage.from("news-videos").getPublicUrl(path);
    await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", userId);
    toast.success("Avatar uploaded");
    setUsers(prev => prev.map(u => u.id === userId ? { ...u, avatar_url: publicUrl } : u));
    if (selectedUser?.id === userId) setSelectedUser(prev => prev ? { ...prev, avatar_url: publicUrl } : prev);
    setAvatarUploading(null);
  };

  const addManualPayment = async () => {
    if (!manualPaymentUserId || !manualPaymentAmount) { toast.error("Select user and enter amount"); return; }
    await supabase.from("payments").insert({ user_id: manualPaymentUserId, amount: Number(manualPaymentAmount), payment_type: manualPaymentType as any, status: "paid", razorpay_payment_id: `manual_${Date.now()}` });
    toast.success("Payment recorded"); setManualPaymentUserId(""); setManualPaymentAmount(""); fetchPayments(); fetchStats();
  };
  const addManualPayout = async () => {
    if (!manualPayoutUserId || !manualPayoutAmount) { toast.error("Select user and enter amount"); return; }
    await supabase.rpc("increment_payout" as any, { target_id: manualPayoutUserId, payout_amount: Number(manualPayoutAmount) });
    toast.success(`₹${manualPayoutAmount} payout added`); setManualPayoutUserId(""); setManualPayoutAmount(""); fetchUsers(); fetchStats();
  };

  const sendBroadcast = async () => {
    if (!broadcastTitle.trim() || !broadcastMessage.trim()) { toast.error("Fill title & message"); return; }
    setSending(true);
    try {
      let targetUsers: string[] = [];
      if (broadcastTarget === "all") { const { data } = await supabase.from("profiles").select("id"); targetUsers = (data || []).map(u => u.id); }
      else { const { data } = await supabase.from("profiles").select("id").eq("role", broadcastTarget as any); targetUsers = (data || []).map(u => u.id); }
      const notifications = targetUsers.map(uid => ({ user_id: uid, title: broadcastTitle, message: broadcastMessage, type: "broadcast" }));
      for (let i = 0; i < notifications.length; i += 100) { await supabase.from("notifications").insert(notifications.slice(i, i + 100)); }
      toast.success(`Sent to ${targetUsers.length} users`); setBroadcastTitle(""); setBroadcastMessage(""); fetchBroadcastHistory();
    } catch { toast.error("Failed"); } finally { setSending(false); }
  };
  const deleteBroadcast = async (title: string, createdAtPrefix: string) => {
    await supabase.from("notifications").delete().eq("type", "broadcast").eq("title", title).gte("created_at", createdAtPrefix + ":00").lt("created_at", createdAtPrefix + ":59.999");
    toast.success("Deleted"); fetchBroadcastHistory();
  };

  // Detail fetchers
  const openUserDetail = async (user: UserProfile) => {
    setSelectedUser(user); setUserDetailOpen(true); setReferredByName(null);
    const [newsRes, payRes, refRes, followersRes, followingRes] = await Promise.all([
      supabase.from("news").select(`id, caption, category, status, created_at, views, likes, is_featured, with_ad, video_url, thumbnail_url, state, city, tags, reporter_id, reporter:profiles!news_reporter_id_fkey(full_name, username, category, state, district)`).eq("reporter_id", user.id).order("created_at", { ascending: false }),
      supabase.from("payments").select(`id, amount, payment_type, status, created_at, razorpay_payment_id, razorpay_order_id, user_id, user:profiles!payments_user_id_fkey(full_name, username)`).eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("referral_tracking").select("*").or(`referrer_id.eq.${user.id},referred_user_id.eq.${user.id}`).order("created_at", { ascending: false }),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", user.id),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
    ]);
    setUserNews((newsRes.data || []).map((item: any) => ({ ...item, reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter })));
    setUserPayments((payRes.data || []).map((item: any) => ({ ...item, user: Array.isArray(item.user) ? item.user[0] : item.user })));
    setUserReferrals(refRes.data || []); setUserFollowers(followersRes.count || 0); setUserFollowing(followingRes.count || 0);
    setUserTotalTime(userActivityMap.get(user.id) || 0);
    if (user.referred_by) {
      const { data: referrerProfile } = await supabase.from("profiles").select("full_name, referral_code, username").eq("id", user.referred_by).single();
      if (referrerProfile) setReferredByName(`${referrerProfile.full_name} (@${referrerProfile.username}) - ${referrerProfile.referral_code || "N/A"}`);
    }
  };
  const openNewsDetail = async (news: NewsItem) => {
    setSelectedNews(news); setNewsDetailOpen(true);
    const { data } = await supabase.from("comments").select("id, content, created_at, user_id").eq("news_id", news.id).order("created_at", { ascending: false });
    if (data && data.length > 0) {
      const userIds = [...new Set(data.map(c => c.user_id))];
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, avatar_url").in("id", userIds);
      const profileMap = new Map((profiles || []).map(p => [p.id, p]));
      setNewsComments(data.map(c => ({ ...c, user: profileMap.get(c.user_id) })));
    } else { setNewsComments([]); }
  };

  const checkExpiringSubscriptions = async () => {
    const sevenDaysLater = new Date(); sevenDaysLater.setDate(sevenDaysLater.getDate() + 7);
    const { data: expiringUsers } = await supabase.from("profiles").select("id, full_name, role, subscription_expires_at").lte("subscription_expires_at", sevenDaysLater.toISOString()).in("role", ["reporter", "paid", "bureau", "state_bureau", "channel"] as any[]);
    if (!expiringUsers || expiringUsers.length === 0) { toast.info("No expiring subscriptions"); return; }
    const now = new Date();
    for (const user of expiringUsers) {
      const expDate = new Date(user.subscription_expires_at!);
      const isExpired = expDate < now;
      await supabase.from("notifications").insert({ user_id: user.id, title: isExpired ? "Your subscription has expired" : "Subscription expiring soon", message: isExpired ? "Renew now to continue access." : `Expires on ${expDate.toLocaleDateString()}. Renew to avoid interruption.`, type: "subscription_reminder" });
    }
    const { data: admins } = await supabase.from("profiles").select("id").eq("role", "admin");
    for (const admin of (admins || [])) {
      await supabase.from("notifications").insert({ user_id: admin.id, title: `${expiringUsers.length} subscriptions expiring`, message: `${expiringUsers.filter(u => new Date(u.subscription_expires_at!) < now).length} expired, ${expiringUsers.filter(u => new Date(u.subscription_expires_at!) >= now).length} expiring within 7 days.`, type: "admin_alert" });
    }
    toast.success(`Notified ${expiringUsers.length} users`);
  };

  // Support chat fetchers
  const fetchChatUsers = async () => {
    const { data } = await supabase.from("support_messages").select("user_id, created_at").order("created_at", { ascending: false });
    if (data) {
      const uniqueUsers = new Map<string, string>();
      (data as any[]).forEach((m: any) => { if (!uniqueUsers.has(m.user_id)) uniqueUsers.set(m.user_id, m.created_at); });
      const userIds = Array.from(uniqueUsers.keys());
      if (userIds.length > 0) {
        const { data: profiles } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").in("id", userIds);
        const unreadCounts = new Map<string, number>();
        const { data: unreadData } = await supabase.from("support_messages").select("user_id").eq("sender_role", "user").eq("read", false);
        (unreadData || []).forEach((m: any) => unreadCounts.set(m.user_id, (unreadCounts.get(m.user_id) || 0) + 1));
        setChatUsers(userIds.map(uid => ({ ...(profiles || []).find((p: any) => p.id === uid), lastMessage: uniqueUsers.get(uid), unread: unreadCounts.get(uid) || 0 })));
      }
    }
  };

  const fetchChatMessages = async (userId: string) => {
    setActiveChatUser(userId);
    const { data } = await supabase.from("support_messages").select("*").eq("user_id", userId).order("created_at", { ascending: true });
    setChatMessages((data as any[]) || []);
    await supabase.from("support_messages").update({ read: true }).eq("user_id", userId).eq("sender_role", "user").eq("read", false);
    setChatUsers(prev => prev.map(u => u.id === userId ? { ...u, unread: 0 } : u));
  };

  const sendChatReply = async () => {
    if (!chatReply.trim() || !activeChatUser || !profile || chatSending) return;
    setChatSending(true);
    await supabase.from("support_messages").insert({ user_id: activeChatUser, sender_id: profile.id, sender_role: "admin", message: chatReply.trim() } as any);
    setChatReply("");
    setChatSending(false);
    fetchChatMessages(activeChatUser);
  };

  // Ads management functions
  const fetchAds = async () => {
    setAdsLoading(true);
    const { data } = await supabase.from("ads").select("*").order("created_at", { ascending: false }) as any;
    setAdsList(data || []);
    setAdsLoading(false);

    // Fetch ad analytics
    const [impressionsRes, clicksRes] = await Promise.all([
      supabase.from("ad_impressions").select("ad_id"),
      supabase.from("ad_clicks").select("ad_id"),
    ]);
    const impMap = new Map<string, number>();
    const clickMap = new Map<string, number>();
    (impressionsRes.data || []).forEach((i: any) => impMap.set(i.ad_id, (impMap.get(i.ad_id) || 0) + 1));
    (clicksRes.data || []).forEach((c: any) => clickMap.set(c.ad_id, (clickMap.get(c.ad_id) || 0) + 1));
    const analytics = (data || []).map((ad: any) => {
      const impressions = impMap.get(ad.id) || 0;
      const clicks = clickMap.get(ad.id) || 0;
      return { ad_title: ad.title.length > 20 ? ad.title.slice(0, 20) + "…" : ad.title, impressions, clicks, ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0 };
    });
    setAdAnalytics(analytics);
  };

  const defaultAdForm = { title: "", description: "", image_url: "", video_url: "", target_url: "", cta_label: "Learn More", placement: ["feed"], audience_type: "free_only", is_free_users_only: true, active: true, ad_format: "landscape" };

  const saveAd = async () => {
    if (!adForm.title || (!adForm.image_url && !adForm.video_url) || !adForm.target_url) { toast.error("Fill required fields (title, image/video, URL)"); return; }
    const payload = { ...adForm, created_by: profile?.id } as any;
    if (adEditId) {
      await supabase.from("ads").update(payload).eq("id", adEditId) as any;
      toast.success("Ad updated");
    } else {
      await supabase.from("ads").insert(payload) as any;
      toast.success("Ad created");
    }
    setAdForm(defaultAdForm);
    setAdEditId(null);
    fetchAds();
  };

  const deleteAd = async (adId: string) => {
    await supabase.from("ads").delete().eq("id", adId) as any;
    toast.success("Ad deleted");
    fetchAds();
  };

  const toggleAdActive = async (adId: string, current: boolean) => {
    await supabase.from("ads").update({ active: !current }).eq("id", adId) as any;
    toast.success(current ? "Ad deactivated" : "Ad activated");
    setAdsList(prev => prev.map(a => a.id === adId ? { ...a, active: !current } : a));
  };

  const uploadAdImage = async (file: File) => {
    setAdImageUploading(true);
    const ext = file.name.split('.').pop();
    const path = `ad_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("ad-images").upload(path, file, { upsert: true });
    if (error) { toast.error("Upload failed"); setAdImageUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from("ad-images").getPublicUrl(path);
    setAdForm(prev => ({ ...prev, image_url: publicUrl }));
    setAdImageUploading(false);
    toast.success("Image uploaded");
  };

  const uploadAdVideo = async (file: File) => {
    if (file.size > 100 * 1024 * 1024) { toast.error("Video must be under 100MB"); return; }
    setAdVideoUploading(true);
    const ext = file.name.split('.').pop();
    const path = `ad_video_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("ad-images").upload(path, file, { upsert: true });
    if (error) { toast.error("Upload failed"); setAdVideoUploading(false); return; }
    const { data: { publicUrl } } = supabase.storage.from("ad-images").getPublicUrl(path);
    setAdForm(prev => ({ ...prev, video_url: publicUrl }));
    setAdVideoUploading(false);
    toast.success("Video uploaded");
  };

  const saveInterstitialFrequency = async (val: string) => {
    setInterstitialFrequency(val);
    await supabase.from("app_settings").update({ value: val } as any).eq("key", "interstitial_frequency");
    toast.success(`Interstitial frequency set to every ${val} pages`);
  };

  const fetchInterstitialFrequency = async () => {
    const { data } = await supabase.from("app_settings").select("value").eq("key", "interstitial_frequency").maybeSingle() as any;
    if (data?.value) setInterstitialFrequency(data.value);
  };

  useEffect(() => { if (isAdmin) { fetchStats(); fetchPayments(); fetchTopReporters(); fetchReferrals(); fetchBroadcastHistory(); fetchUserActivity(); fetchChannelPosts(); fetchAllComments(); fetchChatUsers(); fetchAuditLogs(); fetchReels(); fetchAds(); fetchInterstitialFrequency(); } }, [isAdmin]);

  // Realtime for support chat
  useEffect(() => {
    if (!isAdmin) return;
    const channel = supabase.channel("admin-support").on("postgres_changes", { event: "INSERT", schema: "public", table: "support_messages" }, () => {
      fetchChatUsers();
      if (activeChatUser) fetchChatMessages(activeChatUser);
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isAdmin, activeChatUser]);

  useEffect(() => {
    if (chatScrollRef.current) chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
  }, [chatMessages]);
  useEffect(() => { if (isAdmin) fetchUsers(); }, [isAdmin, roleFilter]);
  useEffect(() => { if (isAdmin) fetchNews(); }, [isAdmin, newsStatus]);
  useEffect(() => { if (isAdmin) fetchChannelPosts(); }, [isAdmin, channelPostStatus]);
  useEffect(() => { if (isAdmin) fetchReels(); }, [isAdmin, reelsStatus]);

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-[hsl(0,0%,6%)]">
        <Shield className="w-12 h-12 text-[hsl(0,0%,40%)] mb-4" />
        <p className="text-[hsl(0,0%,60%)]">Access denied. Admin only.</p>
        <Button className="mt-4" onClick={() => navigate("/")}>Go Home</Button>
      </div>
    );
  }

  // Helpers
  const filteredUsers = users.filter(u => u.full_name.toLowerCase().includes(userSearch.toLowerCase()) || u.username.toLowerCase().includes(userSearch.toLowerCase()) || (u.email || "").toLowerCase().includes(userSearch.toLowerCase()) || (u.employment_id || "").toLowerCase().includes(userSearch.toLowerCase()) || (u.referral_code || "").toLowerCase().includes(userSearch.toLowerCase()));
  const filteredNews = newsList.filter(n => n.caption.toLowerCase().includes(newsSearch.toLowerCase()) || (n.reporter?.full_name || "").toLowerCase().includes(newsSearch.toLowerCase()));
  const filteredChannelPosts = channelPosts.filter(p => p.title.toLowerCase().includes(channelPostSearch.toLowerCase()) || (p.channel?.full_name || "").toLowerCase().includes(channelPostSearch.toLowerCase()));

  const roleBadge = (role: string) => {
    const colors: Record<string, string> = { free: "bg-[hsl(0,0%,20%)] text-[hsl(0,0%,70%)]", paid: "bg-blue-500/20 text-blue-400", reporter: "bg-[hsl(var(--yt-red))]/20 text-[hsl(var(--yt-red))]", bureau: "bg-purple-500/20 text-purple-400", state_bureau: "bg-orange-500/20 text-orange-400", admin: "bg-yellow-500/20 text-yellow-400", channel: "bg-cyan-500/20 text-cyan-400" };
    return colors[role] || colors.free;
  };

  const exportCSV = (data: any[], filename: string) => {
    if (!data.length) return;
    const headers = Object.keys(data[0]);
    const csv = [headers.join(","), ...data.map(row => headers.map(h => JSON.stringify(row[h] ?? "")).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv" }); const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${filename}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  const userDistributionData = [{ name: "Free", value: stats.freeUsers }, { name: "Supporter", value: stats.supporters }, { name: "Reporter", value: stats.activeReporters }, { name: "Bureau", value: stats.bureauChiefs }, { name: "State Bureau", value: stats.stateBureaus }].filter(d => d.value > 0);
  const newsStatusData = [{ name: "Approved", value: stats.approvedNews }, { name: "Pending", value: stats.pendingNews }, { name: "Rejected", value: stats.rejectedNews }].filter(d => d.value > 0);
  const revenueByType = payments.reduce((acc, p) => { const type = p.payment_type.replace(/_/g, " "); acc[type] = (acc[type] || 0) + Number(p.amount); return acc; }, {} as Record<string, number>);
  const revenueChartData = Object.entries(revenueByType).map(([name, value]) => ({ name, value }));

  const InfoRow = ({ icon: Icon, label, value }: { icon: any; label: string; value: string | React.ReactNode }) => (
    <div className="flex items-start gap-3 py-2"><Icon className="w-4 h-4 text-[hsl(0,0%,50%)] mt-0.5 shrink-0" /><div className="flex-1 min-w-0"><p className="text-[10px] text-[hsl(0,0%,50%)]">{label}</p><div className="text-sm font-medium text-white break-all">{value || "-"}</div></div></div>
  );

  // Fetch audit logs
  const fetchAuditLogs = async () => {
    setAuditLogsLoading(true);
    const { data } = await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(200);
    if (data && data.length > 0) {
      const adminIds = [...new Set(data.map((l: any) => l.admin_id))];
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, username").in("id", adminIds);
      const map = new Map((profiles || []).map(p => [p.id, p]));
      setAuditLogs(data.map((l: any) => ({ ...l, admin: map.get(l.admin_id) })));
    } else { setAuditLogs([]); }
    setAuditLogsLoading(false);
  };

  // Log audit action helper
  const logAudit = async (actionType: string, targetType: string, targetId: string, details: any = {}) => {
    if (!profile?.id) return;
    await supabase.from("audit_logs").insert({ admin_id: profile.id, action_type: actionType, target_type: targetType, target_id: targetId, details } as any);
  };

  // Ban user with reason
  const banUserWithReason = async () => {
    if (!banTargetUser) return;
    const bannedUntil = banDuration === "permanent" ? null : banDuration === "7d" ? new Date(Date.now() + 7 * 86400000).toISOString() : banDuration === "30d" ? new Date(Date.now() + 30 * 86400000).toISOString() : null;
    await supabase.from("profiles").update({ is_banned: true, ban_reason: banReason, banned_until: bannedUntil, approval_status: "rejected" as any } as any).eq("id", banTargetUser.id);
    await logAudit("ban_user", "user", banTargetUser.id, { reason: banReason, duration: banDuration });
    toast.success(`${banTargetUser.full_name} banned`);
    setBanDialogOpen(false); setBanReason(""); setBanDuration("permanent"); setBanTargetUser(null);
    fetchUsers();
  };

  // Bulk role change
  const bulkChangeRole = async () => {
    if (!bulkRoleValue || selectedUserIds.size === 0) return;
    for (const uid of selectedUserIds) {
      await supabase.from("profiles").update({ role: bulkRoleValue as any }).eq("id", uid);
      await logAudit("role_change", "user", uid, { new_role: bulkRoleValue });
    }
    toast.success(`${selectedUserIds.size} users updated to ${bulkRoleValue}`);
    setSelectedUserIds(new Set()); setBulkRoleValue(""); fetchUsers();
  };

  // Get pending items for moderation queue
  const pendingModerationItems = [
    ...newsList.filter(n => n.status === "pending").map(n => ({ ...n, _type: "news" as const, _date: n.created_at, _title: n.caption, _author: n.reporter?.full_name || "?" })),
    ...channelPosts.filter(p => p.status === "pending").map(p => ({ ...p, _type: "channel" as const, _date: p.created_at, _title: p.title, _author: p.channel?.full_name || "?" })),
    ...reelsList.filter(r => r.status === "pending").map(r => ({ ...r, _type: "reel" as const, _date: r.created_at, _title: r.title || "Untitled Reel", _author: r.user?.full_name || "?" })),
  ].sort((a, b) => new Date(a._date).getTime() - new Date(b._date).getTime());

  // System health: expiring subscriptions
  const expiringUsers = users.filter(u => {
    if (!u.subscription_expires_at) return false;
    const exp = new Date(u.subscription_expires_at);
    const now = new Date();
    const diff = (exp.getTime() - now.getTime()) / 86400000;
    return diff > 0 && diff <= 30;
  });

  const sidebarItems = [
    { icon: LayoutDashboard, label: "Dashboard", value: "overview" },
    { icon: AlertTriangle, label: "Moderation", value: "moderation", badge: pendingModerationItems.length },
    { icon: BarChart3, label: "Analytics", value: "analytics" },
    { icon: Users, label: "Users", value: "users", badge: stats.todaySignups },
    { icon: Video, label: "News Content", value: "news", badge: stats.pendingNews },
    { icon: Tv, label: "Channels", value: "channels", badge: stats.pendingChannelPosts },
    { icon: Film, label: "Reels", value: "reels", badge: reelsList.filter(r => r.status === "pending").length },
    { icon: MegaphoneIcon, label: "Ad Manager", value: "ads" },
    { icon: MessageSquare, label: "Comments", value: "comments" },
    { icon: DollarSign, label: "Payments", value: "payments" },
    { icon: Crown, label: "Upgrade Users", value: "upgrades" },
    { icon: Gift, label: "Referrals", value: "referrals" },
    { icon: Wallet, label: "Payouts", value: "payouts" },
    { icon: Send, label: "Broadcast", value: "broadcast" },
    { icon: Headphones, label: "Support Chat", value: "chat", badge: chatUsers.reduce((s: number, u: any) => s + (u.unread || 0), 0) },
    { icon: FileText, label: "Audit Log", value: "audit" },
    { icon: Download, label: "Reports", value: "reports" },
    { icon: Activity, label: "System Health", value: "health" },
    { icon: Settings, label: "Settings", value: "settings" },
  ];

  return (
    <div className="flex h-screen bg-[hsl(0,0%,6%)] text-white overflow-hidden text-sm">
      {/* ===== Mobile Sidebar Overlay ===== */}
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ===== YouTube Studio Sidebar ===== */}
      <AnimatePresence>
        {sidebarOpen && (
          <motion.aside
            initial={{ x: -220, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -220, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed md:relative h-full w-[220px] bg-[hsl(0,0%,8%)] border-r border-[hsl(0,0%,16%)] flex flex-col shrink-0 overflow-hidden z-50"
          >
            {/* Studio Logo */}
            <div className="flex items-center gap-2 px-4 py-4 border-b border-[hsl(0,0%,16%)]">
              <div className="w-8 h-8 rounded-lg bg-[hsl(var(--yt-red))] flex items-center justify-center">
                <Play className="w-4 h-4 text-white" fill="white" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-wide">MSS Studio</p>
                <p className="text-[10px] text-[hsl(0,0%,50%)]">Admin Panel</p>
              </div>
              <button className="ml-auto text-[hsl(0,0%,60%)]" onClick={() => setSidebarOpen(false)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav Items */}
            <ScrollArea className="flex-1 px-2 py-3">
              <div className="space-y-0.5">
                {sidebarItems.map(item => (
                  <SidebarItem key={item.value} {...item} active={activeTab === item.value} onClick={() => { setActiveTab(item.value); if (window.innerWidth < 768) setSidebarOpen(false); }} />
                ))}
              </div>
            </ScrollArea>

            {/* Footer */}
            <div className="px-4 py-3 border-t border-[hsl(0,0%,16%)]">
              <Button variant="ghost" size="sm" className="w-full justify-start text-[hsl(0,0%,60%)] hover:text-white" onClick={() => navigate("/")}>
                <ArrowLeft className="w-4 h-4 mr-2" />Back to App
              </Button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ===== Main Content ===== */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 flex items-center gap-2 px-3 md:px-4 bg-[hsl(0,0%,8%)] border-b border-[hsl(0,0%,16%)] shrink-0">
          <Button variant="ghost" size="icon" className="text-[hsl(0,0%,60%)] hover:text-white shrink-0" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu className="w-5 h-5" />
          </Button>
          <h1 className="text-sm md:text-base font-bold capitalize truncate">{sidebarItems.find(s => s.value === activeTab)?.label || "Dashboard"}</h1>
          <div className="flex-1" />
          <Button size="sm" variant="ghost" className="text-[hsl(0,0%,60%)] hover:text-white text-xs gap-1 hidden sm:flex" onClick={checkExpiringSubscriptions}>
            <Bell className="w-4 h-4" /> <span className="hidden md:inline">Sub Reminders</span>
          </Button>
          <Button size="sm" variant="ghost" className="text-[hsl(0,0%,60%)] hover:text-white text-xs gap-1" onClick={() => { fetchStats(); fetchUsers(); fetchNews(); fetchPayments(); fetchReferrals(); fetchAllComments(); fetchChannelPosts(); toast.success("Refreshed"); }}>
            <RefreshCw className="w-4 h-4" />
          </Button>
        </header>

        {/* Content Area */}
        <ScrollArea className="flex-1">
          <div className="p-4 md:p-6 max-w-7xl mx-auto pb-24">

            {/* ===== OVERVIEW ===== */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-blue-400", click: () => setActiveTab("users") },
                    { label: "Total Content", value: stats.totalNews, icon: Video, color: "text-[hsl(var(--yt-red))]", click: () => setActiveTab("news") },
                    { label: "Revenue", value: `₹${stats.totalRevenue.toLocaleString()}`, icon: DollarSign, color: "text-green-400", click: () => setActiveTab("payments") },
                    { label: "Reporters", value: stats.activeReporters, icon: UserPlus, color: "text-orange-400" },
                    { label: "Pending Review", value: stats.pendingNews, icon: Clock, color: "text-yellow-400", click: () => { setNewsStatus("pending"); setActiveTab("news"); } },
                    { label: "Today Signups", value: stats.todaySignups, icon: TrendingUp, color: "text-cyan-400" },
                    { label: "Total Views", value: stats.totalViews.toLocaleString(), icon: Eye, color: "text-blue-400" },
                    { label: "Pending Payouts", value: `₹${stats.totalPendingPayouts.toLocaleString()}`, icon: Wallet, color: "text-orange-400", click: () => setActiveTab("payouts") },
                    { label: "Channels", value: stats.totalChannels, icon: Tv, color: "text-cyan-400" },
                    { label: "Channel Posts", value: stats.totalChannelPosts, icon: FileText, color: "text-purple-400" },
                    { label: "Likes", value: stats.totalLikes.toLocaleString(), icon: Heart, color: "text-pink-400" },
                    { label: "Comments", value: stats.totalComments.toLocaleString(), icon: MessageSquare, color: "text-green-400" },
                  ].map(s => (
                    <motion.div key={s.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={s.click ? "cursor-pointer" : ""} onClick={s.click}>
                      <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4 hover:border-[hsl(0,0%,25%)] transition-colors">
                        <div className="flex items-center gap-3">
                          <s.icon className={cn("w-5 h-5", s.color)} />
                          <div><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Charts */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { title: "User Distribution", data: userDistributionData },
                    { title: "News Status", data: newsStatusData },
                    { title: "Revenue Breakdown", data: revenueChartData },
                  ].map(chart => (
                    <div key={chart.title} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                      <h3 className="text-sm font-bold mb-3">{chart.title}</h3>
                      {chart.data.length > 0 ? (
                        <ResponsiveContainer width="100%" height={180}>
                          <PieChart>
                            <Pie data={chart.data} cx="50%" cy="50%" innerRadius={35} outerRadius={65} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                              {chart.data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : <div className="h-[180px] flex items-center justify-center text-[hsl(0,0%,40%)] text-sm">No data</div>}
                    </div>
                  ))}
                </div>

                {/* Top Earners */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3">Top Earners</h3>
                  {topReporters.length > 0 ? (
                    <ResponsiveContainer width="100%" height={220}>
                      <BarChart data={topReporters} layout="vertical" margin={{ left: 10, right: 20 }}>
                        <XAxis type="number" tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                        <YAxis type="category" dataKey="name" width={90} tick={{ fill: "#fff", fontSize: 11 }} />
                        <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} formatter={(v: number) => `₹${v}`} />
                        <Legend />
                        <Bar dataKey="likes" name="Total (₹)" fill="hsl(210,70%,50%)" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="payout" name="Pending (₹)" fill="hsl(0,100%,50%)" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : <div className="h-[200px] flex items-center justify-center text-[hsl(0,0%,40%)] text-sm">No data</div>}
                </div>

                {/* Ad Performance Analytics */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Megaphone className="w-4 h-4 text-yellow-400" /> Ad Performance (Impressions, Clicks, CTR)</h3>
                  {adAnalytics.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={adAnalytics} margin={{ left: 10, right: 20, bottom: 30 }}>
                          <XAxis dataKey="ad_title" tick={{ fill: "hsl(0,0%,50%)", fontSize: 9 }} angle={-35} textAnchor="end" />
                          <YAxis tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                          <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} />
                          <Legend />
                          <Bar dataKey="impressions" name="Impressions" fill="hsl(210,70%,50%)" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="clicks" name="Clicks" fill="hsl(142,71%,45%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={adAnalytics} margin={{ left: 10, right: 20, bottom: 30 }}>
                          <XAxis dataKey="ad_title" tick={{ fill: "hsl(0,0%,50%)", fontSize: 9 }} angle={-35} textAnchor="end" />
                          <YAxis tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} unit="%" />
                          <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} formatter={(v: number) => `${v}%`} />
                          <Bar dataKey="ctr" name="CTR %" fill="hsl(45,93%,47%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : <div className="h-[100px] flex items-center justify-center text-[hsl(0,0%,40%)] text-sm">No ad data yet</div>}
                  <div className="grid grid-cols-3 gap-3 mt-4">
                    <div className="rounded-lg bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-lg font-bold text-blue-400">{adAnalytics.reduce((s, a) => s + a.impressions, 0).toLocaleString()}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Total Impressions</p>
                    </div>
                    <div className="rounded-lg bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-lg font-bold text-green-400">{adAnalytics.reduce((s, a) => s + a.clicks, 0).toLocaleString()}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Total Clicks</p>
                    </div>
                    <div className="rounded-lg bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-lg font-bold text-yellow-400">{(() => { const ti = adAnalytics.reduce((s, a) => s + a.impressions, 0); const tc = adAnalytics.reduce((s, a) => s + a.clicks, 0); return ti > 0 ? ((tc / ti) * 100).toFixed(2) : "0"; })()}%</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Avg CTR</p>
                    </div>
                  </div>
                </div>


                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: `Review Pending (${stats.pendingNews})`, icon: AlertTriangle, color: "text-yellow-400", action: () => { setNewsStatus("pending"); setActiveTab("news"); } },
                    { label: `Process Payouts (₹${stats.totalPendingPayouts})`, icon: Wallet, color: "text-orange-400", action: () => setActiveTab("payouts") },
                    { label: "Send Broadcast", icon: Send, color: "text-blue-400", action: () => setActiveTab("broadcast") },
                    { label: "Export All Data", icon: Download, color: "text-green-400", action: () => exportCSV(users, "all-users") },
                  ].map(a => (
                    <button key={a.label} onClick={a.action} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4 hover:bg-[hsl(0,0%,14%)] transition-colors text-left">
                      <a.icon className={cn("w-5 h-5 mb-2", a.color)} />
                      <p className="text-xs text-[hsl(0,0%,80%)]">{a.label}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ===== ANALYTICS ===== */}
            {activeTab === "analytics" && (
              <div className="space-y-6">
                {/* Growth metrics */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "Avg Views/Post", value: stats.totalNews > 0 ? Math.round(stats.totalViews / stats.totalNews) : 0, icon: Eye, color: "text-blue-400" },
                    { label: "Avg Likes/Post", value: stats.totalNews > 0 ? Math.round(stats.totalLikes / stats.totalNews) : 0, icon: Heart, color: "text-pink-400" },
                    { label: "Comments/Post", value: stats.totalNews > 0 ? (stats.totalComments / stats.totalNews).toFixed(1) : "0", icon: MessageSquare, color: "text-green-400" },
                    { label: "Followers Total", value: stats.totalFollows.toLocaleString(), icon: UserPlus, color: "text-cyan-400" },
                    { label: "Approval Rate", value: (stats.totalNews > 0 ? ((stats.approvedNews / stats.totalNews) * 100).toFixed(0) : 0) + "%", icon: CheckCircle, color: "text-green-400" },
                    { label: "Ad Boost Posts", value: stats.adBoostNews, icon: Megaphone, color: "text-yellow-400" },
                    { label: "Ch. Subscriptions", value: stats.totalChannelSubscriptions, icon: Tv, color: "text-purple-400" },
                    { label: "Revenue/User", value: `₹${stats.totalUsers > 0 ? Math.round(stats.totalRevenue / stats.totalUsers) : 0}`, icon: DollarSign, color: "text-green-400" },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                      <div className="flex items-center gap-3">
                        <s.icon className={cn("w-5 h-5", s.color)} />
                        <div><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Charts side by side */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                    <h3 className="text-sm font-bold mb-3">User Distribution</h3>
                    {userDistributionData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                          <Pie data={userDistributionData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}>
                            {userDistributionData.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                          </Pie>
                          <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    ) : <div className="h-[220px] flex items-center justify-center text-[hsl(0,0%,40%)] text-sm">No data</div>}
                  </div>
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                    <h3 className="text-sm font-bold mb-3">Revenue by Type</h3>
                    {revenueChartData.length > 0 ? (
                      <ResponsiveContainer width="100%" height={220}>
                        <BarChart data={revenueChartData} margin={{ left: 10, right: 20, bottom: 20 }}>
                          <XAxis dataKey="name" tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} angle={-35} textAnchor="end" />
                          <YAxis tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                          <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", borderRadius: 8, color: "#fff" }} formatter={(v: number) => `₹${v}`} />
                          <Bar dataKey="value" name="Revenue (₹)" fill="hsl(142,71%,45%)" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    ) : <div className="h-[220px] flex items-center justify-center text-[hsl(0,0%,40%)] text-sm">No data</div>}
                  </div>
                </div>

                {/* Top active users by time */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-cyan-400" /> Most Active Users (30 days)</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                    {[...userActivityMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([uid, seconds]) => {
                      const u = users.find(u => u.id === uid);
                      if (!u) return null;
                      return (
                        <div key={uid} className="flex items-center gap-2 p-2 rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)]">
                          <Avatar className="w-7 h-7"><AvatarImage src={u.avatar_url || undefined} /><AvatarFallback className="text-[8px]">{u.full_name[0]}</AvatarFallback></Avatar>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-white truncate">{u.full_name}</p>
                            <p className="text-[10px] text-[hsl(0,0%,50%)]">{ROLE_LABELS[u.role] || u.role}</p>
                          </div>
                          <span className="text-xs font-bold text-cyan-400">{formatDuration(seconds)}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Top content by engagement */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-[hsl(var(--yt-red))]" /> Top Performing Content</h3>
                  <div className="space-y-2">
                    {[...newsList].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8).map(n => (
                      <div key={n.id} className="flex items-center gap-3 p-2 rounded-lg border border-[hsl(0,0%,16%)] hover:bg-[hsl(0,0%,14%)] cursor-pointer" onClick={() => openNewsDetail(n)}>
                        <div className="w-16 h-10 rounded overflow-hidden bg-muted shrink-0">
                          {n.thumbnail_url ? <img src={n.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <video src={n.video_url} className="w-full h-full object-cover" preload="metadata" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white truncate">{n.caption.split("\n\n")[0]}</p>
                          <p className="text-[10px] text-[hsl(0,0%,50%)]">{n.reporter?.full_name || "?"}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs font-bold text-blue-400">{(n.views || 0).toLocaleString()} <span className="text-[hsl(0,0%,50%)] font-normal">views</span></p>
                          <p className="text-[10px] text-pink-400">{(n.likes || 0).toLocaleString()} likes</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== USERS ===== */}
            {activeTab === "users" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(0,0%,40%)]" />
                    <Input placeholder="Search users..." className="pl-10 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" value={userSearch} onChange={e => setUserSearch(e.target.value)} />
                  </div>
                  <Select value={roleFilter} onValueChange={setRoleFilter}>
                    <SelectTrigger className="w-32 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                    <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="free">Free</SelectItem><SelectItem value="paid">Supporter</SelectItem><SelectItem value="reporter">Reporter</SelectItem>
                      <SelectItem value="bureau">Bureau</SelectItem><SelectItem value="state_bureau">State Bureau</SelectItem><SelectItem value="channel">Channel</SelectItem><SelectItem value="admin">Admin</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" className="h-9 w-9 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => exportCSV(users, "users")}><Download className="w-4 h-4" /></Button>
                  <Button variant="outline" size="icon" className="h-9 w-9 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => { fetchUsers(); fetchUserActivity(); }}><RefreshCw className="w-4 h-4" /></Button>
                </div>
                <p className="text-xs text-[hsl(0,0%,50%)]">{filteredUsers.length} users</p>
                {selectedUserIds.size > 0 && (
                  <div className="flex items-center gap-2 p-2 rounded-lg border border-[hsl(0,0%,20%)] bg-[hsl(0,0%,12%)]">
                    <span className="text-xs text-white font-medium">{selectedUserIds.size} selected</span>
                    <Select value={bulkRoleValue} onValueChange={setBulkRoleValue}>
                      <SelectTrigger className="w-28 h-7 text-[10px] bg-[hsl(0,0%,15%)] border-[hsl(0,0%,25%)] text-white"><SelectValue placeholder="Bulk role" /></SelectTrigger>
                      <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="free">Free</SelectItem><SelectItem value="paid">Supporter</SelectItem><SelectItem value="reporter">Reporter</SelectItem><SelectItem value="bureau">Bureau</SelectItem><SelectItem value="channel">Channel</SelectItem></SelectContent>
                    </Select>
                    <Button size="sm" className="h-7 text-xs bg-[hsl(var(--yt-red))] text-white" onClick={bulkChangeRole} disabled={!bulkRoleValue}>Apply</Button>
                    <Button size="sm" variant="ghost" className="h-7 text-xs text-[hsl(0,0%,50%)]" onClick={() => setSelectedUserIds(new Set())}>Clear</Button>
                  </div>
                )}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]">
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">User</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Role</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">Category</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">Location</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">Time</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.map(u => (
                        <TableRow key={u.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)] cursor-pointer" onClick={() => openUserDetail(u)}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="relative group">
                                <Avatar className="w-8 h-8"><AvatarImage src={u.avatar_url || undefined} /><AvatarFallback className="text-[10px] bg-[hsl(var(--yt-red))]/10 text-[hsl(var(--yt-red))]">{u.full_name.charAt(0)}</AvatarFallback></Avatar>
                                <label className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity" onClick={e => e.stopPropagation()}>
                                  <Camera className="w-3 h-3 text-white" />
                                  <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) uploadAvatar(u.id, e.target.files[0]); }} />
                                </label>
                              </div>
                              <div><p className="text-sm font-medium text-white">{u.full_name}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">@{u.username}</p></div>
                            </div>
                          </TableCell>
                          <TableCell><span className={cn("px-2 py-0.5 rounded-full text-[10px] font-medium", roleBadge(u.role))}>{ROLE_LABELS[u.role] || u.role}</span></TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-[hsl(0,0%,60%)] capitalize">{u.category || "-"}</TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-[hsl(0,0%,60%)]">{u.district ? `${u.district}, ` : ""}{u.state || "-"}</TableCell>
                          <TableCell className="hidden md:table-cell text-xs text-[hsl(0,0%,60%)]">{formatDuration(userActivityMap.get(u.id) || 0)}</TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex flex-col md:flex-row items-start md:items-center gap-1">
                              <Select value={u.role} onValueChange={v => updateUserRole(u.id, v)}>
                                <SelectTrigger className="w-20 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                                <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                                  <SelectItem value="free">Free</SelectItem><SelectItem value="paid">Supporter</SelectItem><SelectItem value="reporter">Reporter</SelectItem><SelectItem value="bureau">Bureau</SelectItem><SelectItem value="state_bureau">State Bureau</SelectItem><SelectItem value="channel">Channel</SelectItem><SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                              <Select value={u.category || "none"} onValueChange={v => updateUserCategory(u.id, v === "none" ? "" : v)}>
                                <SelectTrigger className="w-20 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue placeholder="Cat" /></SelectTrigger>
                                <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] max-h-48">
                                  <SelectItem value="none">No Cat</SelectItem>
                                  {NEWS_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}
                                </SelectContent>
                              </Select>
                              <div className="flex items-center gap-0.5">
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => { setBanTargetUser(u); setBanDialogOpen(true); }}><Ban className="w-3.5 h-3.5" /></Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => { if (window.confirm(`Delete ${u.full_name}?`)) deleteUser(u.id); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== NEWS ===== */}
            {activeTab === "news" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(0,0%,40%)]" /><Input placeholder="Search..." className="pl-10 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" value={newsSearch} onChange={e => setNewsSearch(e.target.value)} /></div>
                  <Select value={newsStatus} onValueChange={setNewsStatus}><SelectTrigger className="w-28 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="all">All</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent></Select>
                  {stats.pendingNews > 0 && <Button size="sm" className="h-9 bg-green-600 text-white" onClick={() => { if (window.confirm("Approve all?")) bulkApproveAllPendingNews(); }}><CheckCircle className="w-3.5 h-3.5 mr-1" />Approve All</Button>}
                  <Button variant="outline" size="icon" className="h-9 w-9 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={fetchNews}><RefreshCw className="w-4 h-4" /></Button>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">Content</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Reporter</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">Stats</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Boost</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {filteredNews.map(n => (
                        <TableRow key={n.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)] cursor-pointer" onClick={() => openNewsDetail(n)}>
                          <TableCell className="max-w-[160px] md:max-w-[240px]">
                            <div className="flex items-center gap-2">
                              <div className="w-10 h-10 rounded bg-[hsl(0,0%,15%)] flex items-center justify-center shrink-0"><Play className="w-4 h-4 text-[hsl(var(--yt-red))]" /></div>
                              <div className="min-w-0 overflow-hidden"><p className="text-xs font-medium text-white truncate max-w-[120px] md:max-w-[180px]">{n.caption}</p><p className="text-[10px] text-[hsl(0,0%,50%)] capitalize truncate">{n.category} • {new Date(n.created_at).toLocaleDateString()}</p></div>
                            </div>
                          </TableCell>
                          <TableCell><p className="text-xs text-white">{n.reporter?.full_name || "?"}</p></TableCell>
                          <TableCell className="hidden md:table-cell"><div className="text-[10px] text-[hsl(0,0%,60%)]"><span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{n.views || 0}</span><span className="flex items-center gap-0.5"><Heart className="w-3 h-3" />{n.likes || 0}</span></div></TableCell>
                          <TableCell><span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full", n.status === "approved" ? "bg-green-500/20 text-green-400" : n.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400")}>{n.status}</span></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <Input type="number" placeholder="Views" className="w-16 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={newsBoostViews[n.id] || ""} onChange={e => setNewsBoostViews(prev => ({ ...prev, [n.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-400" onClick={() => boostViews(n.id, Number(newsBoostViews[n.id] || 0))}><Eye className="w-3 h-3" /></Button>
                              <Input type="number" placeholder="Likes" className="w-16 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={newsBoostLikes[n.id] || ""} onChange={e => setNewsBoostLikes(prev => ({ ...prev, [n.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-pink-400" onClick={() => boostLikes(n.id, Number(newsBoostLikes[n.id] || 0))}><Heart className="w-3 h-3" /></Button>
                            </div>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-0.5">
                              {n.status === "pending" && <><Button variant="ghost" size="icon" className="h-7 w-7 text-green-400" onClick={() => approveNews(n.id)}><CheckCircle className="w-4 h-4" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => rejectNews(n.id)}><XCircle className="w-4 h-4" /></Button></>}
                              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => toggleFeatured(n.id, !!n.is_featured)}><Star className={cn("w-3.5 h-3.5", n.is_featured ? "text-yellow-400 fill-yellow-400" : "text-[hsl(0,0%,40%)]")} /></Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteNews(n.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== CHANNELS ===== */}
            {activeTab === "channels" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[{ label: "Channels", value: stats.totalChannels }, { label: "Posts", value: stats.totalChannelPosts }, { label: "Subscribers", value: stats.totalChannelSubscriptions }].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-3 text-center"><p className="text-xl font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(0,0%,40%)]" /><Input placeholder="Search..." className="pl-10 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" value={channelPostSearch} onChange={e => setChannelPostSearch(e.target.value)} /></div>
                  <Select value={channelPostStatus} onValueChange={setChannelPostStatus}><SelectTrigger className="w-28 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="all">All</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent></Select>
                  {stats.pendingChannelPosts > 0 && <Button size="sm" className="h-9 bg-green-600 text-white" onClick={() => { if (window.confirm("Approve all?")) bulkApproveAllPendingChannelPosts(); }}><CheckCircle className="w-3.5 h-3.5 mr-1" />Approve All</Button>}
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">Post</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Channel</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Stats</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Boost</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {filteredChannelPosts.map(p => (
                        <TableRow key={p.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)] cursor-pointer" onClick={() => { setSelectedChannelPost(p); setChannelPostDetailOpen(true); }}>
                          <TableCell className="max-w-[160px] md:max-w-[220px]"><div className="flex items-center gap-2"><div className="w-10 h-10 rounded bg-[hsl(0,0%,15%)] flex items-center justify-center shrink-0">{p.post_type === "video" ? <Play className="w-4 h-4 text-[hsl(var(--yt-red))]" /> : p.post_type === "image" ? <ImageIcon className="w-4 h-4 text-blue-400" /> : <FileText className="w-4 h-4 text-[hsl(0,0%,50%)]" />}</div><div className="min-w-0 overflow-hidden"><p className="text-xs font-medium text-white truncate max-w-[100px] md:max-w-[160px]">{p.title}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{new Date(p.created_at).toLocaleDateString()}</p></div></div></TableCell>
                          <TableCell><p className="text-xs text-white">{p.channel?.full_name || "?"}</p></TableCell>
                          <TableCell><div className="text-[10px] text-[hsl(0,0%,60%)]"><span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{p.views || 0}</span><span className="flex items-center gap-0.5"><Heart className="w-3 h-3" />{p.likes || 0}</span></div></TableCell>
                          <TableCell><span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full", p.status === "approved" ? "bg-green-500/20 text-green-400" : p.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400")}>{p.status}</span></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <Input type="number" placeholder="V" className="w-14 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={chBoostViews[p.id] || ""} onChange={e => setChBoostViews(prev => ({ ...prev, [p.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-400" onClick={() => boostChannelPostViews(p.id, Number(chBoostViews[p.id] || 0))}><Eye className="w-3 h-3" /></Button>
                              <Input type="number" placeholder="L" className="w-14 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={chBoostLikes[p.id] || ""} onChange={e => setChBoostLikes(prev => ({ ...prev, [p.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-pink-400" onClick={() => boostChannelPostLikes(p.id, Number(chBoostLikes[p.id] || 0))}><Heart className="w-3 h-3" /></Button>
                            </div>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-0.5">
                              {p.status === "pending" && <><Button variant="ghost" size="icon" className="h-7 w-7 text-green-400" onClick={() => approveChannelPost(p.id)}><CheckCircle className="w-4 h-4" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => rejectChannelPost(p.id)}><XCircle className="w-4 h-4" /></Button></>}
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteChannelPost(p.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
                <ChannelSubscribersSection users={users} />
                <ReporterFollowersSection users={users} />
              </div>
            )}

            {/* ===== REELS ===== */}
            {activeTab === "reels" && (
              <div className="space-y-4">
                <div className="grid grid-cols-3 gap-3">
                  {[{ label: "Total Reels", value: reelsList.length }, { label: "Pending", value: reelsList.filter(r => r.status === "pending").length }, { label: "Approved", value: reelsList.filter(r => r.status === "approved").length }].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-3 text-center"><p className="text-xl font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(0,0%,40%)]" /><Input placeholder="Search reels..." className="pl-10 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" value={reelsSearch} onChange={e => setReelsSearch(e.target.value)} /></div>
                  <Select value={reelsStatus} onValueChange={setReelsStatus}><SelectTrigger className="w-28 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="all">All</SelectItem><SelectItem value="pending">Pending</SelectItem><SelectItem value="approved">Approved</SelectItem><SelectItem value="rejected">Rejected</SelectItem></SelectContent></Select>
                  {reelsList.filter(r => r.status === "pending").length > 0 && <Button size="sm" className="h-9 bg-green-600 text-white" onClick={() => { if (window.confirm("Approve all pending reels?")) bulkApproveAllPendingReels(); }}><CheckCircle className="w-3.5 h-3.5 mr-1" />Approve All</Button>}
                  <Button variant="outline" size="icon" className="h-9 w-9 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={fetchReels}><RefreshCw className="w-4 h-4" /></Button>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]">
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Reel</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Creator</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">Stats</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Boost</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {reelsList.filter(r => (r.title || "").toLowerCase().includes(reelsSearch.toLowerCase()) || (r.user?.full_name || "").toLowerCase().includes(reelsSearch.toLowerCase())).map(r => (
                        <TableRow key={r.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)] cursor-pointer" onClick={() => { setSelectedReel(r); setReelDetailOpen(true); }}>
                          <TableCell className="max-w-[160px] md:max-w-[220px]">
                            <div className="flex items-center gap-2">
                              <div className="w-10 h-14 rounded bg-[hsl(0,0%,15%)] flex items-center justify-center shrink-0 overflow-hidden">
                                {r.thumbnail_url ? <img src={r.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <Film className="w-4 h-4 text-[hsl(var(--yt-red))]" />}
                              </div>
                              <div className="min-w-0 overflow-hidden">
                                <p className="text-xs font-medium text-white truncate max-w-[100px] md:max-w-[160px]">{r.title || "Untitled Reel"}</p>
                                <p className="text-[10px] text-[hsl(0,0%,50%)]">{new Date(r.created_at).toLocaleDateString()}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Avatar className="w-6 h-6"><AvatarImage src={r.user?.avatar_url || undefined} /><AvatarFallback className="text-[8px]">{r.user?.full_name?.[0] || "?"}</AvatarFallback></Avatar>
                              <div><p className="text-xs text-white">{r.user?.full_name || "?"}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{ROLE_LABELS[r.user?.role] || r.user?.role}</p></div>
                            </div>
                          </TableCell>
                          <TableCell className="hidden md:table-cell"><div className="text-[10px] text-[hsl(0,0%,60%)]"><span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{r.views || 0}</span><span className="flex items-center gap-0.5"><Heart className="w-3 h-3" />{r.likes || 0}</span></div></TableCell>
                          <TableCell><span className={cn("text-[10px] font-medium capitalize px-2 py-0.5 rounded-full", r.status === "approved" ? "bg-green-500/20 text-green-400" : r.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400")}>{r.status}</span></TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-1">
                              <Input type="number" placeholder="V" className="w-14 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={reelBoostViews[r.id] || ""} onChange={e => setReelBoostViews(prev => ({ ...prev, [r.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-blue-400" onClick={() => boostReelViews(r.id, Number(reelBoostViews[r.id] || 0))}><Eye className="w-3 h-3" /></Button>
                              <Input type="number" placeholder="L" className="w-14 h-7 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={reelBoostLikes[r.id] || ""} onChange={e => setReelBoostLikes(prev => ({ ...prev, [r.id]: e.target.value }))} />
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-pink-400" onClick={() => boostReelLikes(r.id, Number(reelBoostLikes[r.id] || 0))}><Heart className="w-3 h-3" /></Button>
                            </div>
                          </TableCell>
                          <TableCell onClick={e => e.stopPropagation()}>
                            <div className="flex items-center gap-0.5">
                              {r.status === "pending" && <><Button variant="ghost" size="icon" className="h-7 w-7 text-green-400" onClick={() => approveReel(r.id)}><CheckCircle className="w-4 h-4" /></Button><Button variant="ghost" size="icon" className="h-7 w-7 text-red-400" onClick={() => rejectReel(r.id)}><XCircle className="w-4 h-4" /></Button></>}
                              <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteReel(r.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}


            {activeTab === "comments" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[hsl(0,0%,40%)]" /><Input placeholder="Search comments..." className="pl-10 h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" value={commentSearch} onChange={e => setCommentSearch(e.target.value)} /></div><Button variant="outline" size="icon" className="h-9 w-9 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={fetchAllComments}><RefreshCw className="w-4 h-4" /></Button></div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">User</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Comment</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)] hidden md:table-cell">On News</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Del</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {allComments.filter(c => c.content.toLowerCase().includes(commentSearch.toLowerCase()) || (c.user?.full_name || "").toLowerCase().includes(commentSearch.toLowerCase())).map(c => (
                        <TableRow key={c.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                          <TableCell><div className="flex items-center gap-2"><Avatar className="w-6 h-6"><AvatarFallback className="text-[8px]">{c.user?.full_name?.charAt(0) || "?"}</AvatarFallback></Avatar><p className="text-xs text-white">{c.user?.full_name || "?"}</p></div></TableCell>
                          <TableCell className="max-w-[300px]"><p className="text-xs text-[hsl(0,0%,80%)] line-clamp-2">{c.content}</p></TableCell>
                          <TableCell className="hidden md:table-cell"><p className="text-xs text-[hsl(0,0%,50%)] truncate max-w-[150px]">{c.news?.caption || "Deleted"}</p></TableCell>
                          <TableCell><Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteComment(c.id)}><Trash2 className="w-3.5 h-3.5" /></Button></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== PAYMENTS ===== */}
            {activeTab === "payments" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[{ label: "Total Revenue", value: `₹${stats.totalRevenue.toLocaleString()}` }, { label: "Subscriptions", value: payments.filter(p => p.payment_type.includes("subscription")).length }, { label: "Ad Boosts", value: payments.filter(p => p.payment_type === "ad_boost").length }, { label: "Ad Revenue", value: `₹${payments.filter(p => p.payment_type === "ad_boost" && (p.status === "paid" || p.status === "completed")).reduce((s, p) => s + Number(p.amount), 0).toLocaleString()}` }].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-3"><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                  ))}
                </div>
                {/* Manual Payment */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h4 className="text-sm font-medium mb-3 text-white">Add Manual Payment</h4>
                  <div className="flex flex-col md:flex-row items-end gap-3">
                    <div className="flex-1 w-full"><Select value={manualPaymentUserId} onValueChange={setManualPaymentUserId}><SelectTrigger className="h-9 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue placeholder="Select user" /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">{users.slice(0, 100).map(u => <SelectItem key={u.id} value={u.id}>{u.full_name} (@{u.username})</SelectItem>)}</SelectContent></Select></div>
                    <Input type="number" placeholder="₹" className="w-full md:w-32 h-9 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={manualPaymentAmount} onChange={e => setManualPaymentAmount(e.target.value)} />
                    <Select value={manualPaymentType} onValueChange={setManualPaymentType}><SelectTrigger className="w-full md:w-36 h-9 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="subscription_paid">Supporter</SelectItem><SelectItem value="subscription_reporter">Reporter</SelectItem><SelectItem value="ad_boost">Ad Boost</SelectItem><SelectItem value="referral_payout">Referral</SelectItem><SelectItem value="likes_payout">Likes</SelectItem></SelectContent></Select>
                    <Button size="sm" className="h-9 bg-[hsl(var(--yt-red))] hover:bg-red-700 text-white" onClick={addManualPayment}>Add</Button>
                  </div>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">User</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Type</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Amount</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Date</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {payments.map(p => (
                        <TableRow key={p.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                          <TableCell className="text-sm text-white">{p.user?.full_name || "?"}</TableCell>
                          <TableCell><span className="text-[10px] capitalize px-2 py-0.5 rounded-full bg-[hsl(0,0%,16%)] text-[hsl(0,0%,70%)]">{p.payment_type.replace(/_/g, " ")}</span></TableCell>
                          <TableCell className="text-sm font-bold text-green-400">₹{Number(p.amount).toLocaleString()}</TableCell>
                          <TableCell><span className={cn("text-[10px] capitalize px-2 py-0.5 rounded-full", (p.status === "completed" || p.status === "paid") ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400")}>{p.status}</span></TableCell>
                          <TableCell className="text-xs text-[hsl(0,0%,50%)]">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== UPGRADE USERS ===== */}
            {activeTab === "upgrades" && (
              <div className="space-y-4">
                <p className="text-sm text-[hsl(0,0%,60%)]">Users who upgraded their plan via Razorpay payments. Shows successful subscription upgrades.</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "Supporters", value: payments.filter(p => p.payment_type === "subscription_paid" && (p.status === "paid" || p.status === "completed")).length },
                    { label: "Reporters", value: payments.filter(p => p.payment_type === "subscription_reporter" && (p.status === "paid" || p.status === "completed")).length },
                    { label: "Ad Boosts", value: payments.filter(p => p.payment_type === "ad_boost" && (p.status === "paid" || p.status === "completed")).length },
                    { label: "Total Upgrades", value: payments.filter(p => (p.status === "paid" || p.status === "completed")).length },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-3 text-center">
                      <p className="text-xl font-bold">{s.value}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]">
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">User</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Current Role</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Payment Type</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Amount</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead>
                        <TableHead className="text-xs text-[hsl(0,0%,60%)]">Date</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments
                        .filter(p => ["subscription_paid", "subscription_reporter", "ad_boost"].includes(p.payment_type))
                        .map(p => {
                          const userProfile = users.find(u => u.id === p.user_id);
                          return (
                            <TableRow key={p.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                              <TableCell>
                                <div className="flex items-center gap-2">
                                  <Avatar className="w-7 h-7">
                                    <AvatarImage src={userProfile?.avatar_url || undefined} />
                                    <AvatarFallback className="text-[8px]">{p.user?.full_name?.[0] || "?"}</AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <p className="text-sm text-white">{p.user?.full_name || "Unknown"}</p>
                                    <p className="text-[10px] text-[hsl(0,0%,50%)]">@{p.user?.username || "?"}</p>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <span className={cn("text-[10px] px-2 py-0.5 rounded-full", roleBadge(userProfile?.role || "free"))}>
                                  {ROLE_LABELS[userProfile?.role || "free"] || userProfile?.role || "Free"}
                                </span>
                              </TableCell>
                              <TableCell>
                                <span className="text-[10px] capitalize px-2 py-0.5 rounded-full bg-[hsl(var(--yt-red))]/20 text-[hsl(var(--yt-red))]">
                                  {p.payment_type.replace(/_/g, " ")}
                                </span>
                              </TableCell>
                              <TableCell className="text-sm font-bold text-green-400">₹{Number(p.amount).toLocaleString()}</TableCell>
                              <TableCell>
                                <span className={cn("text-[10px] capitalize px-2 py-0.5 rounded-full",
                                  (p.status === "completed" || p.status === "paid") ? "bg-green-500/20 text-green-400" : p.status === "created" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400"
                                )}>{p.status}</span>
                              </TableCell>
                              <TableCell className="text-xs text-[hsl(0,0%,50%)]">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                            </TableRow>
                          );
                        })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== REFERRALS ===== */}
            {activeTab === "referrals" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[{ label: "Total", value: referrals.length }, { label: "Reporter", value: referrals.filter(r => r.referral_type === "reporter_signup").length }, { label: "Supporter", value: referrals.filter(r => r.referral_type === "supporter_signup").length }, { label: "Pending", value: referrals.filter(r => r.status === "pending").length }].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-3 text-center"><p className="text-xl font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div>
                  ))}
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">Referrer</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Referred</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Type</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Commission</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Status</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {referrals.map(r => (
                        <TableRow key={r.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                          <TableCell><p className="text-sm text-white">{r.referrer?.full_name || "?"}</p><p className="text-[10px] text-[hsl(0,0%,50%)] font-mono">{r.referrer?.referral_code}</p></TableCell>
                          <TableCell className="text-sm text-white">{r.referred?.full_name || "?"}</TableCell>
                          <TableCell><span className="text-[10px] capitalize px-2 py-0.5 rounded-full bg-[hsl(var(--yt-red))]/20 text-[hsl(var(--yt-red))]">{r.referral_type.replace(/_/g, " ")}</span></TableCell>
                          <TableCell><div className="text-[10px] text-[hsl(0,0%,70%)]"><p>₹{r.referrer_commission}</p>{r.bureau_commission > 0 && <p>Bureau: ₹{r.bureau_commission}</p>}{r.state_bureau_commission > 0 && <p>State: ₹{r.state_bureau_commission}</p>}</div></TableCell>
                          <TableCell><span className={cn("text-[10px] capitalize px-2 py-0.5 rounded-full", r.status === "paid" ? "bg-green-500/20 text-green-400" : "bg-yellow-500/20 text-yellow-400")}>{r.status}</span></TableCell>
                          <TableCell>{r.status === "pending" && <Button size="sm" className="h-7 text-xs bg-green-600 text-white" onClick={async () => { await supabase.from("referral_tracking").update({ status: "paid", paid_at: new Date().toISOString() } as any).eq("id", r.id); toast.success("Paid"); fetchReferrals(); }}>Mark Paid</Button>}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== PAYOUTS ===== */}
            {activeTab === "payouts" && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4"><p className="text-2xl font-bold text-orange-400">₹{stats.totalPendingPayouts.toLocaleString()}</p><p className="text-xs text-[hsl(0,0%,50%)]">Total Pending</p></div>
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                    <h4 className="text-sm font-medium mb-2 text-white">Add Manual Payout</h4>
                    <div className="flex gap-2">
                      <Select value={manualPayoutUserId} onValueChange={setManualPayoutUserId}><SelectTrigger className="h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white flex-1"><SelectValue placeholder="User" /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">{users.filter(u => ["reporter", "bureau", "state_bureau"].includes(u.role)).map(u => <SelectItem key={u.id} value={u.id}>{u.full_name}</SelectItem>)}</SelectContent></Select>
                      <Input type="number" placeholder="₹" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={manualPayoutAmount} onChange={e => setManualPayoutAmount(e.target.value)} />
                      <Button size="sm" className="h-8 bg-[hsl(var(--yt-red))]" onClick={addManualPayout}>Add</Button>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]"><TableHead className="text-xs text-[hsl(0,0%,60%)]">User</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Role</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Earned</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Pending</TableHead><TableHead className="text-xs text-[hsl(0,0%,60%)]">Actions</TableHead></TableRow></TableHeader>
                    <TableBody>
                      {users.filter(u => (u.pending_payout || 0) > 0).map(u => (
                        <TableRow key={u.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                          <TableCell><div className="flex items-center gap-2"><Avatar className="w-7 h-7"><AvatarImage src={u.avatar_url || undefined} /><AvatarFallback className="text-[8px]">{u.full_name[0]}</AvatarFallback></Avatar><p className="text-sm text-white">{u.full_name}</p></div></TableCell>
                          <TableCell><span className={cn("text-[10px] px-2 py-0.5 rounded-full", roleBadge(u.role))}>{ROLE_LABELS[u.role]}</span></TableCell>
                          <TableCell className="text-sm text-white">₹{u.total_earnings || 0}</TableCell>
                          <TableCell className="text-sm font-bold text-orange-400">₹{u.pending_payout || 0}</TableCell>
                          <TableCell><Button size="sm" className="h-7 text-xs bg-green-600 text-white" onClick={() => markPayout(u.id, u.pending_payout || 0)}>Mark Paid</Button></TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== BROADCAST ===== */}
            {activeTab === "broadcast" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6 space-y-4">
                  <h3 className="text-lg font-bold">Send Broadcast</h3>
                  <Select value={broadcastTarget} onValueChange={setBroadcastTarget}><SelectTrigger className="h-10 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="all">All ({stats.totalUsers})</SelectItem><SelectItem value="free">Free ({stats.freeUsers})</SelectItem><SelectItem value="paid">Supporters ({stats.supporters})</SelectItem><SelectItem value="reporter">Reporters ({stats.activeReporters})</SelectItem><SelectItem value="channel">Channels ({stats.totalChannels})</SelectItem></SelectContent></Select>
                  <Input placeholder="Title..." className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={broadcastTitle} onChange={e => setBroadcastTitle(e.target.value)} />
                  <Textarea placeholder="Message..." className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" rows={4} value={broadcastMessage} onChange={e => setBroadcastMessage(e.target.value)} />
                  <Button className="w-full bg-[hsl(var(--yt-red))] hover:bg-red-700 text-white" onClick={sendBroadcast} disabled={sending}>{sending ? "Sending..." : "Send Broadcast"}</Button>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6">
                  <h3 className="text-lg font-bold mb-4">History</h3>
                  <ScrollArea className="h-[400px]">
                    {broadcastHistory.length === 0 ? <p className="text-sm text-[hsl(0,0%,40%)] text-center py-8">No broadcasts</p> : broadcastHistory.map((b, i) => (
                      <div key={i} className="p-3 rounded-lg border border-[hsl(0,0%,16%)] mb-2 hover:bg-[hsl(0,0%,14%)]">
                        <div className="flex items-start justify-between"><div><p className="text-sm font-medium text-white">{b.title}</p><p className="text-xs text-[hsl(0,0%,50%)] mt-0.5 line-clamp-2">{b.message}</p><span className="text-[10px] text-[hsl(0,0%,40%)]">{new Date(b.created_at).toLocaleString()} • {b.count} users</span></div><Button variant="ghost" size="icon" className="h-7 w-7 text-red-500" onClick={() => deleteBroadcast(b.title, b.created_at.slice(0, 16))}><Trash2 className="w-3.5 h-3.5" /></Button></div>
                      </div>
                    ))}
                  </ScrollArea>
                </div>
              </div>
            )}

            {/* ===== SUPPORT CHAT ===== */}
            {activeTab === "chat" && (
              <div className="flex flex-col md:flex-row gap-4 h-[calc(100vh-10rem)]">
                {/* User List */}
                <div className="w-full md:w-72 shrink-0 rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,8%)] flex flex-col overflow-hidden max-h-[40vh] md:max-h-none">
                  <div className="p-3 border-b border-[hsl(0,0%,16%)] space-y-2">
                    <h3 className="text-sm font-bold flex items-center gap-2"><Headphones className="w-4 h-4 text-[hsl(var(--yt-red))]" /> Support Chats</h3>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[hsl(0,0%,40%)]" />
                      <Input placeholder="Search user to start chat..." className="pl-8 h-8 text-[10px] bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white placeholder:text-[hsl(0,0%,40%)]" onChange={async e => {
                        const q = e.target.value;
                        if (!q.trim()) { setChatUsers(prev => prev); return; }
                        const { data } = await supabase.from("profiles").select("id, full_name, username, avatar_url, role").or(`full_name.ilike.%${q}%,username.ilike.%${q}%`).limit(10);
                        if (data && data.length > 0) {
                          const existingIds = new Set(chatUsers.map((u: any) => u.id));
                          const newUsers = data.filter(u => !existingIds.has(u.id)).map(u => ({ ...u, unread: 0, lastMessage: null }));
                          if (newUsers.length > 0) setChatUsers(prev => [...newUsers, ...prev]);
                        }
                      }} />
                    </div>
                  </div>
                  <ScrollArea className="flex-1">
                    {chatUsers.length === 0 ? (
                      <p className="text-xs text-[hsl(0,0%,40%)] text-center py-8">No support chats yet</p>
                    ) : chatUsers.map((u: any) => (
                      <button key={u.id} onClick={() => fetchChatMessages(u.id)} className={cn("w-full flex items-center gap-3 p-3 text-left hover:bg-[hsl(0,0%,14%)] transition-colors border-b border-[hsl(0,0%,12%)]", activeChatUser === u.id && "bg-[hsl(0,0%,14%)]")}>
                        <Avatar className="w-8 h-8"><AvatarImage src={u.avatar_url || undefined} /><AvatarFallback className="text-[10px] bg-[hsl(var(--yt-red))]/10 text-[hsl(var(--yt-red))]">{u.full_name?.[0] || "?"}</AvatarFallback></Avatar>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium text-white truncate">{u.full_name || "Unknown"}</p>
                          <p className="text-[10px] text-[hsl(0,0%,50%)]">@{u.username} • {ROLE_LABELS[u.role] || u.role}</p>
                        </div>
                        {u.unread > 0 && <span className="w-5 h-5 bg-[hsl(var(--yt-red))] text-white text-[10px] rounded-full flex items-center justify-center font-bold">{u.unread}</span>}
                      </button>
                    ))}
                  </ScrollArea>
                </div>

                {/* Chat Area */}
                <div className="flex-1 rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,8%)] flex flex-col overflow-hidden">
                  {!activeChatUser ? (
                    <div className="flex-1 flex items-center justify-center flex-col gap-3">
                      <Headphones className="w-12 h-12 text-[hsl(0,0%,25%)]" />
                      <p className="text-sm text-[hsl(0,0%,40%)]">Select a user to view their support chat</p>
                    </div>
                  ) : (
                    <>
                      {/* Chat header */}
                      <div className="p-3 border-b border-[hsl(0,0%,16%)] flex items-center gap-3">
                        <Avatar className="w-8 h-8"><AvatarImage src={chatUsers.find((u: any) => u.id === activeChatUser)?.avatar_url} /><AvatarFallback className="text-[10px]">{chatUsers.find((u: any) => u.id === activeChatUser)?.full_name?.[0]}</AvatarFallback></Avatar>
                        <div><p className="text-sm font-medium text-white">{chatUsers.find((u: any) => u.id === activeChatUser)?.full_name}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">@{chatUsers.find((u: any) => u.id === activeChatUser)?.username}</p></div>
                      </div>
                      {/* Messages */}
                      <div ref={chatScrollRef} className="flex-1 overflow-y-auto p-4 space-y-2">
                        {chatMessages.length === 0 ? <p className="text-xs text-[hsl(0,0%,40%)] text-center py-8">No messages</p> : chatMessages.map((msg: any) => (
                          <div key={msg.id} className={cn("flex", msg.sender_role === "admin" ? "justify-end" : "justify-start")}>
                            <div className={cn("max-w-[70%] px-3 py-2 rounded-2xl text-sm", msg.sender_role === "admin" ? "bg-[hsl(var(--yt-red))] text-white rounded-br-md" : "bg-[hsl(0,0%,15%)] text-white rounded-bl-md")}>
                              <p className="break-words">{msg.message}</p>
                              <p className={cn("text-[9px] mt-0.5", msg.sender_role === "admin" ? "text-white/60" : "text-[hsl(0,0%,50%)]")}>{new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      {/* Reply input */}
                      <div className="p-3 border-t border-[hsl(0,0%,16%)]">
                        <form onSubmit={e => { e.preventDefault(); sendChatReply(); }} className="flex items-center gap-2">
                          <Input placeholder="Type reply..." className="flex-1 h-9 text-sm bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={chatReply} onChange={e => setChatReply(e.target.value)} disabled={chatSending} />
                          <Button type="submit" size="icon" className="h-9 w-9 bg-[hsl(var(--yt-red))] hover:bg-red-700" disabled={!chatReply.trim() || chatSending}><Send className="w-4 h-4" /></Button>
                        </form>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* ===== MODERATION QUEUE ===== */}
            {activeTab === "moderation" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold flex items-center gap-2"><AlertTriangle className="w-5 h-5 text-yellow-400" /> Moderation Queue ({pendingModerationItems.length})</h2>
                  <div className="flex items-center gap-2">
                    {moderationSelected.size > 0 && (
                      <Button size="sm" className="bg-green-600 text-white" onClick={async () => {
                        for (const id of moderationSelected) {
                          const item = pendingModerationItems.find(i => i.id === id);
                          if (!item) continue;
                          if (item._type === "news") { await approveNews(id); await logAudit("approve", "news", id, { title: item._title }); }
                          else { await approveChannelPost(id); await logAudit("approve", "channel_post", id, { title: item._title }); }
                        }
                        setModerationSelected(new Set()); toast.success(`${moderationSelected.size} items approved`);
                      }}><CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve Selected ({moderationSelected.size})</Button>
                    )}
                    <Button size="sm" className="bg-green-600 text-white" onClick={() => { if (window.confirm("Approve all pending?")) { bulkApproveAllPendingNews(); bulkApproveAllPendingChannelPosts(); } }}><CheckCircle className="w-3.5 h-3.5 mr-1" /> Approve All</Button>
                  </div>
                </div>
                {pendingModerationItems.length === 0 ? (
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-12 text-center">
                    <CheckCircle className="w-12 h-12 text-green-400 mx-auto mb-3" />
                    <p className="text-lg font-bold text-white">All caught up!</p>
                    <p className="text-sm text-[hsl(0,0%,50%)]">No pending items to review</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {pendingModerationItems.map(item => (
                      <div key={item.id} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4 flex items-center gap-4 hover:border-[hsl(0,0%,25%)] transition-colors">
                        <input type="checkbox" checked={moderationSelected.has(item.id)} onChange={e => {
                          const next = new Set(moderationSelected);
                          e.target.checked ? next.add(item.id) : next.delete(item.id);
                          setModerationSelected(next);
                        }} className="w-4 h-4 rounded accent-[hsl(var(--yt-red))]" />
                        <div className="w-16 h-10 rounded overflow-hidden bg-[hsl(0,0%,15%)] shrink-0 flex items-center justify-center">
                          {item._type === "news" ? <Video className="w-4 h-4 text-[hsl(var(--yt-red))]" /> : <Tv className="w-4 h-4 text-cyan-400" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-white truncate">{item._title}</p>
                          <p className="text-[10px] text-[hsl(0,0%,50%)]">{item._author} • {item._type === "news" ? "News" : "Channel Post"} • {new Date(item._date).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button size="sm" className="h-8 bg-green-600 text-white text-xs" onClick={async () => {
                            if (item._type === "news") { await approveNews(item.id); await logAudit("approve", "news", item.id, { title: item._title }); }
                            else { await approveChannelPost(item.id); await logAudit("approve", "channel_post", item.id, { title: item._title }); }
                          }}><CheckCircle className="w-3.5 h-3.5" /></Button>
                          <Button size="sm" variant="outline" className="h-8 text-red-400 border-red-500/30 text-xs" onClick={async () => {
                            const reason = prompt("Rejection reason (optional):");
                            if (item._type === "news") { await rejectNews(item.id); await logAudit("reject", "news", item.id, { title: item._title, reason }); }
                            else { await rejectChannelPost(item.id); await logAudit("reject", "channel_post", item.id, { title: item._title, reason }); }
                          }}><XCircle className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ===== AUDIT LOG ===== */}
            {activeTab === "audit" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold flex items-center gap-2"><FileText className="w-5 h-5 text-blue-400" /> Audit Log</h2>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="h-8 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => exportCSV(auditLogs.map(l => ({ action: l.action_type, target: l.target_type, target_id: l.target_id, admin: l.admin?.full_name, date: l.created_at, details: JSON.stringify(l.details) })), "audit-log")}><Download className="w-3.5 h-3.5 mr-1" /> Export</Button>
                    <Button variant="outline" size="icon" className="h-8 w-8 border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={fetchAuditLogs}><RefreshCw className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] overflow-auto bg-[hsl(0,0%,8%)]">
                  <Table>
                    <TableHeader><TableRow className="border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)]">
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Time</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Admin</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Action</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Target</TableHead>
                      <TableHead className="text-xs text-[hsl(0,0%,60%)]">Details</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {auditLogsLoading ? <TableRow><TableCell colSpan={5} className="text-center text-[hsl(0,0%,40%)] py-8">Loading...</TableCell></TableRow> :
                      auditLogs.length === 0 ? <TableRow><TableCell colSpan={5} className="text-center text-[hsl(0,0%,40%)] py-8">No audit logs yet</TableCell></TableRow> :
                      auditLogs.map(log => (
                        <TableRow key={log.id} className="border-[hsl(0,0%,14%)] hover:bg-[hsl(0,0%,12%)]">
                          <TableCell className="text-xs text-[hsl(0,0%,60%)] whitespace-nowrap">{new Date(log.created_at).toLocaleString()}</TableCell>
                          <TableCell className="text-xs text-white">{log.admin?.full_name || "System"}</TableCell>
                          <TableCell><span className={cn("text-[10px] px-2 py-0.5 rounded-full font-medium",
                            log.action_type.includes("approve") ? "bg-green-500/20 text-green-400" :
                            log.action_type.includes("reject") || log.action_type.includes("ban") || log.action_type.includes("delete") ? "bg-red-500/20 text-red-400" :
                            "bg-blue-500/20 text-blue-400"
                          )}>{log.action_type}</span></TableCell>
                          <TableCell className="text-xs text-[hsl(0,0%,60%)]">{log.target_type} <span className="text-[hsl(0,0%,40%)]">#{log.target_id?.slice(0, 8)}</span></TableCell>
                          <TableCell className="text-xs text-[hsl(0,0%,50%)] max-w-[200px] truncate">{log.details ? JSON.stringify(log.details).slice(0, 80) : "-"}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* ===== REPORTS ===== */}
            {activeTab === "reports" && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold flex items-center gap-2"><Download className="w-5 h-5 text-green-400" /> Reports & Export</h2>
                <div className="flex items-center gap-3 mb-4">
                  <label className="text-xs text-[hsl(0,0%,60%)]">Date Range:</label>
                  <Input type="date" className="w-40 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                  <span className="text-xs text-[hsl(0,0%,40%)]">to</span>
                  <Input type="date" className="w-40 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { title: "Users Report", desc: `${users.length} users`, icon: Users, color: "text-blue-400", action: () => {
                      const filtered = dateFrom ? users.filter(u => new Date(u.created_at) >= new Date(dateFrom) && (!dateTo || new Date(u.created_at) <= new Date(dateTo + "T23:59:59"))) : users;
                      exportCSV(filtered.map(u => ({ name: u.full_name, username: u.username, email: u.email, role: u.role, state: u.state, district: u.district, category: u.category, subscription_type: u.subscription_type, subscription_expires: u.subscription_expires_at, joined: u.created_at, earnings: u.total_earnings, pending: u.pending_payout })), "users-report");
                    }},
                    { title: "Payments Report", desc: `${payments.length} transactions`, icon: DollarSign, color: "text-green-400", action: () => {
                      const filtered = dateFrom ? payments.filter(p => new Date(p.created_at) >= new Date(dateFrom) && (!dateTo || new Date(p.created_at) <= new Date(dateTo + "T23:59:59"))) : payments;
                      exportCSV(filtered.map(p => ({ user: p.user?.full_name, amount: p.amount, type: p.payment_type, status: p.status, razorpay_id: p.razorpay_payment_id, date: p.created_at })), "payments-report");
                    }},
                    { title: "Referrals Report", desc: `${referrals.length} referrals`, icon: Gift, color: "text-purple-400", action: () => {
                      exportCSV(referrals.map(r => ({ referrer: r.referrer?.full_name, referred: r.referred?.full_name, type: r.referral_type, commission: r.referrer_commission, bureau_commission: r.bureau_commission, status: r.status, date: r.created_at })), "referrals-report");
                    }},
                    { title: "News Content Report", desc: `${newsList.length} posts`, icon: Video, color: "text-[hsl(var(--yt-red))]", action: () => {
                      exportCSV(newsList.map(n => ({ caption: n.caption?.slice(0, 100), reporter: n.reporter?.full_name, category: n.category, status: n.status, views: n.views, likes: n.likes, featured: n.is_featured, ad_boost: n.with_ad, date: n.created_at })), "news-report");
                    }},
                    { title: "Channel Posts Report", desc: `${channelPosts.length} posts`, icon: Tv, color: "text-cyan-400", action: () => {
                      exportCSV(channelPosts.map(p => ({ title: p.title, channel: p.channel?.full_name, type: p.post_type, status: p.status, views: p.views, likes: p.likes, date: p.created_at })), "channel-posts-report");
                    }},
                    { title: "Audit Log Report", desc: `${auditLogs.length} entries`, icon: FileText, color: "text-orange-400", action: () => {
                      exportCSV(auditLogs.map(l => ({ admin: l.admin?.full_name, action: l.action_type, target: l.target_type, target_id: l.target_id, details: JSON.stringify(l.details), date: l.created_at })), "audit-log-report");
                    }},
                  ].map(r => (
                    <button key={r.title} onClick={r.action} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6 hover:border-[hsl(0,0%,25%)] transition-colors text-left">
                      <r.icon className={cn("w-8 h-8 mb-3", r.color)} />
                      <p className="text-sm font-bold text-white">{r.title}</p>
                      <p className="text-xs text-[hsl(0,0%,50%)] mt-1">{r.desc}</p>
                      <p className="text-[10px] text-[hsl(var(--yt-red))] mt-2 flex items-center gap-1"><Download className="w-3 h-3" /> Download CSV</p>
                    </button>
                  ))}
                </div>

                {/* Revenue summary */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6">
                  <h3 className="text-sm font-bold mb-4">Revenue Summary</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-xl font-bold text-green-400">₹{stats.totalRevenue.toLocaleString()}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Total Revenue</p>
                    </div>
                    <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-xl font-bold text-orange-400">₹{stats.totalPendingPayouts.toLocaleString()}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Pending Payouts</p>
                    </div>
                    <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-xl font-bold text-blue-400">{stats.activeReporters}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Active Reporters</p>
                    </div>
                    <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                      <p className="text-xl font-bold text-cyan-400">{stats.totalChannels}</p>
                      <p className="text-[10px] text-[hsl(0,0%,50%)]">Active Channels</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ===== SYSTEM HEALTH ===== */}
            {activeTab === "health" && (
              <div className="space-y-6">
                <h2 className="text-lg font-bold flex items-center gap-2"><Activity className="w-5 h-5 text-cyan-400" /> System Health</h2>

                {/* Quick stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: "Active Sessions (30d)", value: userActivityMap.size, icon: Users, color: "text-blue-400" },
                    { label: "Expiring Subs (30d)", value: expiringUsers.length, icon: AlertTriangle, color: expiringUsers.length > 0 ? "text-yellow-400" : "text-green-400" },
                    { label: "Failed Payments", value: payments.filter(p => p.status === "failed").length, icon: XCircle, color: "text-red-400" },
                    { label: "Pending Payouts", value: users.filter(u => (u.pending_payout || 0) > 0).length, icon: Wallet, color: "text-orange-400" },
                  ].map(s => (
                    <div key={s.label} className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                      <div className="flex items-center gap-3"><s.icon className={cn("w-5 h-5", s.color)} /><div><p className="text-lg font-bold">{s.value}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p></div></div>
                    </div>
                  ))}
                </div>

                {/* Expiring subscriptions */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Bell className="w-4 h-4 text-yellow-400" /> Subscription Expiry Alerts</h3>
                  {expiringUsers.length === 0 ? (
                    <p className="text-xs text-[hsl(0,0%,40%)] text-center py-6">No subscriptions expiring in the next 30 days</p>
                  ) : (
                    <div className="space-y-2 max-h-[300px] overflow-auto">
                      {expiringUsers.sort((a, b) => new Date(a.subscription_expires_at!).getTime() - new Date(b.subscription_expires_at!).getTime()).map(u => {
                        const daysLeft = Math.ceil((new Date(u.subscription_expires_at!).getTime() - Date.now()) / 86400000);
                        return (
                          <div key={u.id} className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(0,0%,16%)] hover:bg-[hsl(0,0%,14%)]">
                            <Avatar className="w-8 h-8"><AvatarImage src={u.avatar_url || undefined} /><AvatarFallback className="text-[10px]">{u.full_name[0]}</AvatarFallback></Avatar>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-white">{u.full_name}</p>
                              <p className="text-[10px] text-[hsl(0,0%,50%)]">@{u.username} • {ROLE_LABELS[u.role]} • {u.subscription_type || "N/A"}</p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className={cn("text-xs font-bold", daysLeft <= 7 ? "text-red-400" : daysLeft <= 14 ? "text-yellow-400" : "text-green-400")}>{daysLeft}d left</p>
                              <p className="text-[10px] text-[hsl(0,0%,50%)]">{new Date(u.subscription_expires_at!).toLocaleDateString()}</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Storage buckets */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Database className="w-4 h-4 text-blue-400" /> Storage Buckets</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {["news-videos", "channel-content", "avatars", "aadhar-documents"].map(bucket => (
                      <div key={bucket} className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                        <Database className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                        <p className="text-xs font-medium text-white">{bucket}</p>
                        <p className="text-[10px] text-[hsl(0,0%,50%)] mt-1">{bucket === "aadhar-documents" ? "Private" : "Public"}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Platform stats grid */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <h3 className="text-sm font-bold mb-3 flex items-center gap-2"><Globe className="w-4 h-4 text-green-400" /> Platform Overview</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                    {[
                      { l: "Total Users", v: stats.totalUsers }, { l: "Free Users", v: stats.freeUsers }, { l: "Supporters", v: stats.supporters },
                      { l: "Reporters", v: stats.activeReporters }, { l: "Bureau Chiefs", v: stats.bureauChiefs }, { l: "State Bureaus", v: stats.stateBureaus },
                      { l: "Channels", v: stats.totalChannels }, { l: "Total News", v: stats.totalNews }, { l: "Channel Posts", v: stats.totalChannelPosts },
                      { l: "Total Views", v: stats.totalViews }, { l: "Total Likes", v: stats.totalLikes }, { l: "Total Comments", v: stats.totalComments },
                    ].map(i => (
                      <div key={i.l} className="flex justify-between p-2 border-b border-[hsl(0,0%,14%)] last:border-0">
                        <span className="text-xs text-[hsl(0,0%,60%)]">{i.l}</span>
                        <span className="text-xs font-bold text-white">{typeof i.v === "number" ? i.v.toLocaleString() : i.v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ===== ADS MANAGER ===== */}
            {activeTab === "ads" && (
              <div className="space-y-6">
                {/* Interstitial Frequency Setting */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-bold flex items-center gap-2"><Settings className="w-4 h-4 text-yellow-400" /> Interstitial Ad Frequency</h3>
                      <p className="text-[11px] text-[hsl(0,0%,50%)] mt-1">Show full-screen interstitial ad every N page navigations</p>
                    </div>
                    <Select value={interstitialFrequency} onValueChange={saveInterstitialFrequency}>
                      <SelectTrigger className="w-32 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                        {["2", "3", "4", "5", "7", "10"].map(v => <SelectItem key={v} value={v}>Every {v} pages</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Ad Form */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6">
                  <h3 className="text-lg font-bold mb-4">{adEditId ? "Edit Ad" : "Create New Ad"}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Title *</label>
                      <Input className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={adForm.title} onChange={e => setAdForm(p => ({ ...p, title: e.target.value }))} placeholder="Ad title" />
                    </div>
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Target URL *</label>
                      <Input className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={adForm.target_url} onChange={e => setAdForm(p => ({ ...p, target_url: e.target.value }))} placeholder="https://..." />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Description</label>
                      <Textarea className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" rows={2} value={adForm.description} onChange={e => setAdForm(p => ({ ...p, description: e.target.value }))} placeholder="Short ad description" />
                    </div>

                    {/* Image Upload */}
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Ad Image {!adForm.video_url ? "*" : "(optional poster)"}</label>
                      {adForm.image_url ? (
                        <div className="relative rounded-lg overflow-hidden border border-[hsl(0,0%,20%)]">
                          <img src={adForm.image_url} alt="Ad preview" className="w-full h-32 object-cover" />
                          <button onClick={() => setAdForm(p => ({ ...p, image_url: "" }))} className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <label className={cn("flex flex-col items-center justify-center h-32 rounded-lg border-2 border-dashed border-[hsl(0,0%,20%)] cursor-pointer hover:border-[hsl(var(--yt-red))] transition-colors", adImageUploading && "opacity-50 pointer-events-none")}>
                          <ImageIcon className="w-6 h-6 text-[hsl(0,0%,50%)] mb-1" />
                          <span className="text-xs text-[hsl(0,0%,50%)]">{adImageUploading ? "Uploading..." : "Upload Image"}</span>
                          <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) uploadAdImage(e.target.files[0]); }} />
                        </label>
                      )}
                    </div>

                    {/* Video Upload */}
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Ad Video (optional, max 100MB)</label>
                      {adForm.video_url ? (
                        <div className="relative rounded-lg overflow-hidden border border-[hsl(0,0%,20%)]">
                          <video src={adForm.video_url} className="w-full h-32 object-cover" controls muted />
                          <button onClick={() => setAdForm(p => ({ ...p, video_url: "" }))} className="absolute top-1 right-1 p-1 rounded-full bg-black/60 text-white"><X className="w-3 h-3" /></button>
                        </div>
                      ) : (
                        <label className={cn("flex flex-col items-center justify-center h-32 rounded-lg border-2 border-dashed border-[hsl(0,0%,20%)] cursor-pointer hover:border-blue-500 transition-colors", adVideoUploading && "opacity-50 pointer-events-none")}>
                          <Film className="w-6 h-6 text-[hsl(0,0%,50%)] mb-1" />
                          <span className="text-xs text-[hsl(0,0%,50%)]">{adVideoUploading ? "Uploading..." : "Upload Video"}</span>
                          <input type="file" accept="video/*" className="hidden" onChange={e => { if (e.target.files?.[0]) uploadAdVideo(e.target.files[0]); }} />
                        </label>
                      )}
                    </div>

                    {/* Ad Format */}
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Ad Format / Style</label>
                      <Select value={adForm.ad_format} onValueChange={v => setAdForm(p => ({ ...p, ad_format: v }))}>
                        <SelectTrigger className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                        <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                          <SelectItem value="auto">🤖 Auto (detect from media)</SelectItem>
                          <SelectItem value="landscape">🖼 Landscape (16:9)</SelectItem>
                          <SelectItem value="portrait">📱 Portrait (9:16)</SelectItem>
                          <SelectItem value="square">⬜ Square (1:1)</SelectItem>
                          <SelectItem value="full_page">📄 Full Page</SelectItem>
                          <SelectItem value="banner">🔖 Banner Strip</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Placement */}
                    <div>
                      <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Placement</label>
                      <div className="flex flex-wrap gap-2">
                        {["feed", "interstitial", "detail", "channels", "reels", "all"].map(p => (
                          <button key={p} onClick={() => {
                            setAdForm(prev => ({
                              ...prev,
                              placement: prev.placement.includes(p) ? prev.placement.filter(x => x !== p) : [...prev.placement, p]
                            }));
                          }} className={cn("text-[11px] px-2.5 py-1 rounded-full border transition-colors", adForm.placement.includes(p) ? "bg-[hsl(var(--yt-red))] border-[hsl(var(--yt-red))] text-white" : "border-[hsl(0,0%,25%)] text-[hsl(0,0%,60%)] hover:border-[hsl(0,0%,40%)]")}>
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* CTA & Toggles */}
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">CTA Label</label>
                        <Select value={adForm.cta_label} onValueChange={v => setAdForm(p => ({ ...p, cta_label: v }))}>
                          <SelectTrigger className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                            {["Learn More", "Shop Now", "Visit", "Download", "Subscribe", "Apply Now", "Get Started", "Watch Now", "Install"].map(l => <SelectItem key={l} value={l}>{l}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="text-xs text-[hsl(0,0%,60%)]">Free users only</label>
                        <button onClick={() => setAdForm(p => ({ ...p, is_free_users_only: !p.is_free_users_only }))} className={cn("w-10 h-5 rounded-full transition-colors", adForm.is_free_users_only ? "bg-[hsl(var(--yt-red))]" : "bg-[hsl(0,0%,25%)]")}>
                          <div className={cn("w-4 h-4 rounded-full bg-white transition-transform", adForm.is_free_users_only ? "translate-x-5" : "translate-x-0.5")} />
                        </button>
                      </div>
                      <div className="flex items-center gap-3">
                        <label className="text-xs text-[hsl(0,0%,60%)]">Active</label>
                        <button onClick={() => setAdForm(p => ({ ...p, active: !p.active }))} className={cn("w-10 h-5 rounded-full transition-colors", adForm.active ? "bg-green-500" : "bg-[hsl(0,0%,25%)]")}>
                          <div className={cn("w-4 h-4 rounded-full bg-white transition-transform", adForm.active ? "translate-x-5" : "translate-x-0.5")} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-4">
                    <Button className="bg-[hsl(var(--yt-red))] text-white hover:bg-[hsl(var(--yt-red))]/90" onClick={saveAd}>{adEditId ? "Update Ad" : "Create Ad"}</Button>
                    {adEditId && <Button variant="outline" className="border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => { setAdEditId(null); setAdForm(defaultAdForm); }}>Cancel</Button>}
                  </div>
                </div>

                {/* Ads List */}
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] overflow-hidden">
                  <div className="p-4 border-b border-[hsl(0,0%,16%)] flex items-center justify-between">
                    <h3 className="font-bold">All Ads ({adsList.length})</h3>
                    <Button size="sm" variant="outline" className="border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={fetchAds}><RefreshCw className="w-3 h-3 mr-1" />Refresh</Button>
                  </div>
                  {adsLoading ? (
                    <div className="p-8 text-center text-[hsl(0,0%,50%)]">Loading...</div>
                  ) : adsList.length === 0 ? (
                    <div className="p-8 text-center text-[hsl(0,0%,50%)]">No ads created yet</div>
                  ) : (
                    <div className="divide-y divide-[hsl(0,0%,16%)]">
                      {adsList.map(ad => (
                        <div key={ad.id} className="flex items-center gap-4 p-4 hover:bg-[hsl(0,0%,12%)] transition-colors">
                          <div className="w-24 h-14 rounded-lg overflow-hidden bg-[hsl(0,0%,15%)] shrink-0">
                            {ad.video_url ? (
                              <video src={ad.video_url} className="w-full h-full object-cover" muted preload="metadata" />
                            ) : (
                              <img src={ad.image_url} alt="" className="w-full h-full object-cover" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-white truncate">{ad.title}</p>
                              <span className={cn("text-[10px] px-2 py-0.5 rounded-full", ad.active ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400")}>{ad.active ? "Active" : "Inactive"}</span>
                              {ad.video_url && <span className="text-[10px] px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-400">Video</span>}
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400">{ad.ad_format || "landscape"}</span>
                              {ad.is_free_users_only && <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400">Free Only</span>}
                            </div>
                            <p className="text-[11px] text-[hsl(0,0%,50%)] truncate">{ad.target_url}</p>
                            <div className="flex items-center gap-3 mt-1 text-[10px] text-[hsl(0,0%,50%)]">
                              <span><Eye className="w-3 h-3 inline mr-0.5" />{ad.impressions || 0} views</span>
                              <span><ExternalLink className="w-3 h-3 inline mr-0.5" />{ad.clicks || 0} clicks</span>
                              <span>{(ad.placement || []).join(", ")}</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <Button size="sm" variant="ghost" className="text-[hsl(0,0%,60%)] h-8 w-8 p-0" onClick={() => toggleAdActive(ad.id, ad.active)}>
                              {ad.active ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                            </Button>
                            <Button size="sm" variant="ghost" className="text-blue-400 h-8 w-8 p-0" onClick={() => { setAdEditId(ad.id); setAdForm({ title: ad.title, description: ad.description || "", image_url: ad.image_url, video_url: ad.video_url || "", target_url: ad.target_url, cta_label: ad.cta_label || "Learn More", placement: ad.placement || ["feed"], audience_type: ad.audience_type || "free_only", is_free_users_only: ad.is_free_users_only ?? true, active: ad.active, ad_format: ad.ad_format || "landscape" }); }}>
                              <ImageIcon className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="sm" variant="ghost" className="text-red-400 h-8 w-8 p-0" onClick={() => { if (window.confirm("Delete this ad?")) deleteAd(ad.id); }}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ad Analytics Section */}
                {adAnalytics.length > 0 && (
                  <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6 space-y-4">
                    <h3 className="text-lg font-bold flex items-center gap-2"><BarChart3 className="w-5 h-5 text-green-400" /> Ad Analytics & Insights</h3>
                    
                    {/* Summary stats */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { label: "Total Impressions", value: adAnalytics.reduce((s, a) => s + a.impressions, 0).toLocaleString(), color: "text-blue-400" },
                        { label: "Total Clicks", value: adAnalytics.reduce((s, a) => s + a.clicks, 0).toLocaleString(), color: "text-green-400" },
                        { label: "Avg CTR", value: (adAnalytics.reduce((s, a) => s + a.ctr, 0) / Math.max(adAnalytics.length, 1)).toFixed(2) + "%", color: "text-yellow-400" },
                        { label: "Active Ads", value: adsList.filter(a => a.active).length.toString(), color: "text-cyan-400" },
                      ].map(s => (
                        <div key={s.label} className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-3 text-center">
                          <p className={cn("text-xl font-bold", s.color)}>{s.value}</p>
                          <p className="text-[10px] text-[hsl(0,0%,50%)]">{s.label}</p>
                        </div>
                      ))}
                    </div>

                    {/* Charts */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-4">
                        <p className="text-xs font-medium text-[hsl(0,0%,60%)] mb-3">Impressions vs Clicks</p>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={adAnalytics.slice(0, 8)}>
                            <XAxis dataKey="ad_title" tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                            <YAxis tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                            <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", color: "#fff", fontSize: 12 }} />
                            <Bar dataKey="impressions" fill="hsl(210,70%,50%)" name="Impressions" radius={[4,4,0,0]} />
                            <Bar dataKey="clicks" fill="hsl(142,71%,45%)" name="Clicks" radius={[4,4,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-4">
                        <p className="text-xs font-medium text-[hsl(0,0%,60%)] mb-3">CTR % by Ad</p>
                        <ResponsiveContainer width="100%" height={200}>
                          <BarChart data={adAnalytics.slice(0, 8)}>
                            <XAxis dataKey="ad_title" tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} />
                            <YAxis tick={{ fill: "hsl(0,0%,50%)", fontSize: 10 }} unit="%" />
                            <Tooltip contentStyle={{ background: "hsl(0,0%,12%)", border: "1px solid hsl(0,0%,20%)", color: "#fff", fontSize: 12 }} />
                            <Bar dataKey="ctr" fill="hsl(45,93%,47%)" name="CTR %" radius={[4,4,0,0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* AI Suggestions */}
                    <div className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-4">
                      <p className="text-sm font-bold mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-yellow-400" /> Optimization Suggestions</p>
                      <div className="space-y-2">
                        {(() => {
                          const suggestions: string[] = [];
                          const avgCtr = adAnalytics.reduce((s, a) => s + a.ctr, 0) / Math.max(adAnalytics.length, 1);
                          const lowPerformers = adAnalytics.filter(a => a.ctr < avgCtr * 0.5 && a.impressions > 10);
                          const highPerformers = adAnalytics.filter(a => a.ctr > avgCtr * 1.5 && a.impressions > 10);
                          const noClicks = adAnalytics.filter(a => a.clicks === 0 && a.impressions > 20);
                          
                          if (avgCtr < 1) suggestions.push("📊 Average CTR is below 1%. Consider using more engaging visuals and stronger CTAs.");
                          if (lowPerformers.length > 0) suggestions.push(`⚠️ ${lowPerformers.length} ad(s) perform below average. Review: ${lowPerformers.map(a => a.ad_title).join(", ")}`);
                          if (highPerformers.length > 0) suggestions.push(`🌟 Top performers: ${highPerformers.map(a => a.ad_title).join(", ")} — consider increasing their placement coverage.`);
                          if (noClicks.length > 0) suggestions.push(`❌ ${noClicks.length} ad(s) have impressions but zero clicks. Update creative or targeting.`);
                          if (adsList.filter(a => a.video_url).length === 0) suggestions.push("🎬 No video ads detected. Video ads typically get 2-3x higher engagement.");
                          if (adsList.filter(a => a.ad_format === "portrait").length === 0) suggestions.push("📱 Add portrait (9:16) format ads for better mobile performance.");
                          if (suggestions.length === 0) suggestions.push("✅ Your ads are performing well! Keep monitoring and testing new creatives.");
                          
                          return suggestions.map((s, i) => (
                            <div key={i} className="flex items-start gap-2 p-2 rounded-lg bg-[hsl(0,0%,14%)]">
                              <span className="text-xs text-[hsl(0,0%,80%)]">{s}</span>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>

                    {/* Per-ad performance table */}
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow className="border-[hsl(0,0%,16%)]">
                            <TableHead className="text-[hsl(0,0%,60%)]">Ad</TableHead>
                            <TableHead className="text-[hsl(0,0%,60%)]">Impressions</TableHead>
                            <TableHead className="text-[hsl(0,0%,60%)]">Clicks</TableHead>
                            <TableHead className="text-[hsl(0,0%,60%)]">CTR</TableHead>
                            <TableHead className="text-[hsl(0,0%,60%)]">Performance</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {adAnalytics.map((a, i) => {
                            const avgCtr = adAnalytics.reduce((s, x) => s + x.ctr, 0) / Math.max(adAnalytics.length, 1);
                            const perf = a.ctr > avgCtr * 1.5 ? "Excellent" : a.ctr > avgCtr * 0.8 ? "Good" : a.ctr > 0 ? "Below Avg" : "No clicks";
                            const perfColor = perf === "Excellent" ? "text-green-400" : perf === "Good" ? "text-blue-400" : perf === "Below Avg" ? "text-yellow-400" : "text-red-400";
                            return (
                              <TableRow key={i} className="border-[hsl(0,0%,14%)]">
                                <TableCell className="text-xs text-white">{a.ad_title}</TableCell>
                                <TableCell className="text-xs text-[hsl(0,0%,70%)]">{a.impressions.toLocaleString()}</TableCell>
                                <TableCell className="text-xs text-[hsl(0,0%,70%)]">{a.clicks.toLocaleString()}</TableCell>
                                <TableCell className="text-xs font-bold text-yellow-400">{a.ctr}%</TableCell>
                                <TableCell className={cn("text-xs font-medium", perfColor)}>{perf}</TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ===== SETTINGS ===== */}
            {activeTab === "settings" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6 space-y-3">
                  <h3 className="text-lg font-bold">Quick Actions</h3>
                  {[
                    { label: `Approve All News (${stats.pendingNews})`, icon: CheckCircle, color: "text-green-400", action: () => { if (window.confirm("Approve?")) bulkApproveAllPendingNews(); } },
                    { label: `Approve All Channel Posts (${stats.pendingChannelPosts})`, icon: CheckCircle, color: "text-green-400", action: () => { if (window.confirm("Approve?")) bulkApproveAllPendingChannelPosts(); } },
                    { label: "Refresh All Data", icon: RefreshCw, color: "text-blue-400", action: () => { fetchStats(); fetchUsers(); fetchNews(); fetchPayments(); fetchReferrals(); fetchAllComments(); fetchChannelPosts(); toast.success("Refreshed"); } },
                    { label: "Export Users CSV", icon: Download, color: "text-cyan-400", action: () => exportCSV(users, "users") },
                    { label: "Export Payments CSV", icon: Download, color: "text-cyan-400", action: () => exportCSV(payments, "payments") },
                  ].map(a => (
                    <button key={a.label} onClick={a.action} className="w-full flex items-center gap-3 p-3 rounded-lg border border-[hsl(0,0%,16%)] hover:bg-[hsl(0,0%,14%)] transition-colors text-left">
                      <a.icon className={cn("w-5 h-5", a.color)} /><span className="text-sm text-white">{a.label}</span>
                    </button>
                  ))}
                </div>
                <div className="rounded-xl border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,10%)] p-6">
                  <h3 className="text-lg font-bold mb-4">Platform Summary</h3>
                  <div className="space-y-2">
                    {[{ label: "Total Users", value: stats.totalUsers }, { label: "Free", value: stats.freeUsers }, { label: "Reporters", value: stats.activeReporters }, { label: "Channels", value: stats.totalChannels }, { label: "Revenue", value: `₹${stats.totalRevenue.toLocaleString()}` }, { label: "Pending Payouts", value: `₹${stats.totalPendingPayouts.toLocaleString()}` }, { label: "Total News", value: stats.totalNews }, { label: "Comments", value: stats.totalComments }].map(i => (
                      <div key={i.label} className="flex justify-between py-2 border-b border-[hsl(0,0%,14%)] last:border-0"><span className="text-sm text-[hsl(0,0%,60%)]">{i.label}</span><span className="text-sm font-bold text-white">{i.value}</span></div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>
        </ScrollArea>
      </div>

      {/* ===== USER DETAIL MODAL ===== */}
      <Dialog open={userDetailOpen} onOpenChange={setUserDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] p-0 bg-[hsl(0,0%,10%)] border-[hsl(0,0%,20%)] text-white">
          <ScrollArea className="max-h-[90vh]">
            {selectedUser && (
              <div className="p-6">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-3">
                    <div className="relative group">
                      <Avatar className="w-12 h-12 border-2 border-[hsl(var(--yt-red))]/30"><AvatarImage src={selectedUser.avatar_url || undefined} /><AvatarFallback className="bg-[hsl(var(--yt-red))]/10 text-[hsl(var(--yt-red))]">{selectedUser.full_name.charAt(0)}</AvatarFallback></Avatar>
                      <label className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                        <Camera className="w-4 h-4 text-white" />
                        <input type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) uploadAvatar(selectedUser.id, e.target.files[0]); }} />
                      </label>
                    </div>
                    <div><p className="text-lg font-bold">{selectedUser.full_name}</p><p className="text-sm text-[hsl(0,0%,50%)] font-normal">@{selectedUser.username}</p></div>
                    <span className={cn("px-3 py-1 rounded-full text-xs font-medium ml-auto", roleBadge(selectedUser.role))}>{ROLE_LABELS[selectedUser.role] || selectedUser.role}</span>
                  </DialogTitle>
                </DialogHeader>
                <div className="mt-4 grid grid-cols-2 gap-x-6">
                  <InfoRow icon={Mail} label="Email" value={selectedUser.email || "-"} />
                  <InfoRow icon={Phone} label="Phone" value={selectedUser.phone || "-"} />
                  <InfoRow icon={MapPin} label="Location" value={`${selectedUser.district ? selectedUser.district + ", " : ""}${selectedUser.state || "-"}`} />
                  <InfoRow icon={Calendar} label="Joined" value={new Date(selectedUser.created_at).toLocaleDateString()} />
                  {selectedUser.employment_id && <InfoRow icon={CreditCard} label="ID" value={selectedUser.employment_id} />}
                  {selectedUser.referral_code && <InfoRow icon={Gift} label="Referral" value={selectedUser.referral_code} />}
                  <InfoRow icon={Timer} label="Time (30d)" value={formatDuration(userTotalTime)} />
                  {referredByName && <InfoRow icon={Gift} label="Referred By" value={referredByName} />}
                </div>
                <Separator className="my-4 bg-[hsl(0,0%,16%)]" />
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {[{ v: userFollowers, l: "Followers" }, { v: userFollowing, l: "Following" }, { v: `₹${selectedUser.total_earnings || 0}`, l: "Earned" }, { v: `₹${selectedUser.pending_payout || 0}`, l: "Pending" }, { v: userNews.length, l: "Videos" }].map(s => (
                    <div key={s.l} className="rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)] p-2 text-center"><p className="text-base font-bold">{s.v}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">{s.l}</p></div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Select value={selectedUser.role} onValueChange={v => { updateUserRole(selectedUser.id, v); setSelectedUser({ ...selectedUser, role: v }); }}><SelectTrigger className="w-28 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]"><SelectItem value="free">Free</SelectItem><SelectItem value="paid">Supporter</SelectItem><SelectItem value="reporter">Reporter</SelectItem><SelectItem value="bureau">Bureau</SelectItem><SelectItem value="state_bureau">State Bureau</SelectItem><SelectItem value="channel">Channel</SelectItem><SelectItem value="admin">Admin</SelectItem></SelectContent></Select>
                  <Select value={selectedUser.category || "none"} onValueChange={v => { const val = v === "none" ? null : v; updateUserCategory(selectedUser.id, val || ""); setSelectedUser({ ...selectedUser, category: val }); }}><SelectTrigger className="w-28 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue placeholder="Category" /></SelectTrigger><SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] max-h-48"><SelectItem value="none">No Category</SelectItem>{NEWS_CATEGORIES.map(c => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent></Select>
                  <Button size="sm" variant="outline" className="border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => { resetUserPayout(selectedUser.id); setUserDetailOpen(false); }}><RotateCcw className="w-3 h-3 mr-1" />Reset</Button>
                  <Button size="sm" className="bg-red-600 text-white" onClick={() => { setBanTargetUser(selectedUser); setBanDialogOpen(true); setUserDetailOpen(false); }}><Ban className="w-3 h-3 mr-1" />Ban</Button>
                  <Button size="sm" className="bg-red-800 text-white" onClick={() => { if (window.confirm(`Delete ${selectedUser.full_name}?`)) { deleteUser(selectedUser.id); setUserDetailOpen(false); } }}><Trash2 className="w-3 h-3 mr-1" />Delete</Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===== NEWS DETAIL MODAL ===== */}
      <Dialog open={newsDetailOpen} onOpenChange={setNewsDetailOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0 bg-[hsl(0,0%,10%)] border-[hsl(0,0%,20%)] text-white">
          <ScrollArea className="max-h-[90vh]">
            {selectedNews && (
              <div className="p-6">
                <DialogHeader><DialogTitle className="text-lg font-bold">{selectedNews.caption}</DialogTitle></DialogHeader>
                <div className="mt-4 rounded-xl overflow-hidden bg-black aspect-[9/16] max-h-[300px]"><video src={selectedNews.video_url} controls className="w-full h-full object-contain" /></div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div><p className="text-[hsl(0,0%,50%)]">Reporter</p><p className="font-medium">{selectedNews.reporter?.full_name || "?"}</p></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Category</p><p className="font-medium capitalize">{selectedNews.category}</p></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Views/Likes</p><p className="font-medium">{selectedNews.views || 0} / {selectedNews.likes || 0}</p></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Status</p><span className={cn("text-[10px] capitalize px-2 py-0.5 rounded-full", selectedNews.status === "approved" ? "bg-green-500/20 text-green-400" : selectedNews.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400")}>{selectedNews.status}</span></div>
                </div>
                {/* Boost controls in modal */}
                <div className="mt-3 flex items-center gap-2">
                  <Input type="number" placeholder="Views" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={newsBoostViews[selectedNews.id] || ""} onChange={e => setNewsBoostViews(prev => ({ ...prev, [selectedNews.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-blue-400 border-blue-500/30" onClick={() => boostViews(selectedNews.id, Number(newsBoostViews[selectedNews.id] || 0))}><Eye className="w-3 h-3 mr-1" />Add Views</Button>
                  <Input type="number" placeholder="Likes" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={newsBoostLikes[selectedNews.id] || ""} onChange={e => setNewsBoostLikes(prev => ({ ...prev, [selectedNews.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-pink-400 border-pink-500/30" onClick={() => boostLikes(selectedNews.id, Number(newsBoostLikes[selectedNews.id] || 0))}><Heart className="w-3 h-3 mr-1" />Add Likes</Button>
                </div>
                <Separator className="my-4 bg-[hsl(0,0%,16%)]" />
                <h4 className="text-sm font-medium mb-2">Comments ({newsComments.length})</h4>
                <div className="space-y-2 max-h-48 overflow-auto">
                  {newsComments.length === 0 ? <p className="text-xs text-[hsl(0,0%,40%)] text-center py-4">No comments</p> : newsComments.map((c: any) => (
                    <div key={c.id} className="p-2 rounded-lg border border-[hsl(0,0%,16%)]"><p className="text-[10px] text-[hsl(0,0%,50%)]">{c.user?.full_name || "?"}</p><p className="text-xs">{c.content}</p></div>
                  ))}
                </div>
                <div className="flex gap-2 mt-4">
                  {selectedNews.status === "pending" && <><Button size="sm" className="bg-green-600 text-white" onClick={() => { approveNews(selectedNews.id); setNewsDetailOpen(false); }}>Approve</Button><Button size="sm" variant="outline" className="text-red-400 border-red-500/30" onClick={() => { rejectNews(selectedNews.id); setNewsDetailOpen(false); }}>Reject</Button></>}
                  <Button size="sm" variant="outline" onClick={() => { toggleFeatured(selectedNews.id, !!selectedNews.is_featured); setNewsDetailOpen(false); }}><Star className={cn("w-3 h-3 mr-1", selectedNews.is_featured && "text-yellow-400 fill-yellow-400")} />{selectedNews.is_featured ? "Unfeature" : "Feature"}</Button>
                  <Button size="sm" className="bg-red-600 text-white" onClick={() => { deleteNews(selectedNews.id); setNewsDetailOpen(false); }}><Trash2 className="w-3 h-3 mr-1" />Delete</Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===== CHANNEL POST DETAIL MODAL ===== */}
      <Dialog open={channelPostDetailOpen} onOpenChange={setChannelPostDetailOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0 bg-[hsl(0,0%,10%)] border-[hsl(0,0%,20%)] text-white">
          <ScrollArea className="max-h-[90vh]">
            {selectedChannelPost && (
              <div className="p-6">
                <DialogHeader><DialogTitle className="text-lg font-bold">{selectedChannelPost.title}</DialogTitle></DialogHeader>
                {selectedChannelPost.post_type === "video" && selectedChannelPost.video_url && <div className="mt-4 rounded-xl overflow-hidden bg-black aspect-video"><video src={selectedChannelPost.video_url} controls className="w-full h-full object-contain" /></div>}
                {selectedChannelPost.post_type === "image" && selectedChannelPost.image_urls?.length > 0 && <div className="mt-4 grid grid-cols-2 gap-2">{selectedChannelPost.image_urls.map((url: string, i: number) => <img key={i} src={url} alt="" className="rounded-lg w-full aspect-square object-cover" />)}</div>}
                {selectedChannelPost.post_type === "text" && selectedChannelPost.content && <div className="mt-4 p-4 rounded-xl bg-[hsl(0,0%,14%)] text-sm whitespace-pre-wrap">{selectedChannelPost.content}</div>}
                <div className="mt-3 flex items-center gap-2">
                  <Input type="number" placeholder="Views" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={chBoostViews[selectedChannelPost.id] || ""} onChange={e => setChBoostViews(prev => ({ ...prev, [selectedChannelPost.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-blue-400 border-blue-500/30" onClick={() => boostChannelPostViews(selectedChannelPost.id, Number(chBoostViews[selectedChannelPost.id] || 0))}><Eye className="w-3 h-3 mr-1" />Views</Button>
                  <Input type="number" placeholder="Likes" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={chBoostLikes[selectedChannelPost.id] || ""} onChange={e => setChBoostLikes(prev => ({ ...prev, [selectedChannelPost.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-pink-400 border-pink-500/30" onClick={() => boostChannelPostLikes(selectedChannelPost.id, Number(chBoostLikes[selectedChannelPost.id] || 0))}><Heart className="w-3 h-3 mr-1" />Likes</Button>
                </div>
                <div className="flex gap-2 mt-4">
                  {selectedChannelPost.status === "pending" && <><Button size="sm" className="bg-green-600 text-white" onClick={() => { approveChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}>Approve</Button><Button size="sm" variant="outline" className="text-red-400 border-red-500/30" onClick={() => { rejectChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}>Reject</Button></>}
                  <Button size="sm" className="bg-red-600 text-white" onClick={() => { deleteChannelPost(selectedChannelPost.id); setChannelPostDetailOpen(false); }}><Trash2 className="w-3 h-3 mr-1" />Delete</Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===== REEL DETAIL MODAL ===== */}
      <Dialog open={reelDetailOpen} onOpenChange={setReelDetailOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] p-0 bg-[hsl(0,0%,10%)] border-[hsl(0,0%,20%)] text-white">
          <ScrollArea className="max-h-[90vh]">
            {selectedReel && (
              <div className="p-6">
                <DialogHeader><DialogTitle className="text-lg font-bold">{selectedReel.title || "Untitled Reel"}</DialogTitle></DialogHeader>
                <div className="mt-4 rounded-xl overflow-hidden bg-black aspect-[9/16] max-h-[350px]">
                  <video src={selectedReel.video_url} controls className="w-full h-full object-contain" />
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div><p className="text-[hsl(0,0%,50%)]">Creator</p><p className="font-medium">{selectedReel.user?.full_name || "?"} ({ROLE_LABELS[selectedReel.user?.role] || selectedReel.user?.role})</p></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Views / Likes</p><p className="font-medium">{selectedReel.views || 0} / {selectedReel.likes || 0}</p></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Status</p><span className={cn("text-[10px] capitalize px-2 py-0.5 rounded-full", selectedReel.status === "approved" ? "bg-green-500/20 text-green-400" : selectedReel.status === "pending" ? "bg-yellow-500/20 text-yellow-400" : "bg-red-500/20 text-red-400")}>{selectedReel.status}</span></div>
                  <div><p className="text-[hsl(0,0%,50%)]">Date</p><p className="font-medium">{new Date(selectedReel.created_at).toLocaleString()}</p></div>
                </div>
                {selectedReel.description && <p className="mt-3 text-xs text-[hsl(0,0%,70%)] whitespace-pre-wrap">{selectedReel.description}</p>}
                {selectedReel.tags?.length > 0 && <div className="mt-2 flex flex-wrap gap-1">{selectedReel.tags.map((t: string, i: number) => <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-[hsl(0,0%,16%)] text-[hsl(0,0%,60%)]">#{t}</span>)}</div>}
                <div className="mt-3 flex items-center gap-2">
                  <Input type="number" placeholder="Views" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={reelBoostViews[selectedReel.id] || ""} onChange={e => setReelBoostViews(prev => ({ ...prev, [selectedReel.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-blue-400 border-blue-500/30" onClick={() => boostReelViews(selectedReel.id, Number(reelBoostViews[selectedReel.id] || 0))}><Eye className="w-3 h-3 mr-1" />Views</Button>
                  <Input type="number" placeholder="Likes" className="w-20 h-8 text-xs bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" value={reelBoostLikes[selectedReel.id] || ""} onChange={e => setReelBoostLikes(prev => ({ ...prev, [selectedReel.id]: e.target.value }))} />
                  <Button size="sm" variant="outline" className="text-pink-400 border-pink-500/30" onClick={() => boostReelLikes(selectedReel.id, Number(reelBoostLikes[selectedReel.id] || 0))}><Heart className="w-3 h-3 mr-1" />Likes</Button>
                </div>
                <div className="flex gap-2 mt-4">
                  {selectedReel.status === "pending" && <><Button size="sm" className="bg-green-600 text-white" onClick={() => { approveReel(selectedReel.id); setReelDetailOpen(false); }}>Approve</Button><Button size="sm" variant="outline" className="text-red-400 border-red-500/30" onClick={() => { rejectReel(selectedReel.id); setReelDetailOpen(false); }}>Reject</Button></>}
                  <Button size="sm" className="bg-red-600 text-white" onClick={() => { deleteReel(selectedReel.id); setReelDetailOpen(false); }}><Trash2 className="w-3 h-3 mr-1" />Delete</Button>
                </div>
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* ===== BAN DIALOG ===== */}
      <Dialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <DialogContent className="max-w-md bg-[hsl(0,0%,10%)] border-[hsl(0,0%,20%)] text-white">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Ban className="w-5 h-5 text-red-400" /> Ban User</DialogTitle></DialogHeader>
          {banTargetUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg border border-[hsl(0,0%,16%)] bg-[hsl(0,0%,12%)]">
                <Avatar className="w-10 h-10"><AvatarImage src={banTargetUser.avatar_url || undefined} /><AvatarFallback>{banTargetUser.full_name[0]}</AvatarFallback></Avatar>
                <div><p className="text-sm font-bold">{banTargetUser.full_name}</p><p className="text-[10px] text-[hsl(0,0%,50%)]">@{banTargetUser.username} • {ROLE_LABELS[banTargetUser.role]}</p></div>
              </div>
              <div>
                <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Ban Duration</label>
                <Select value={banDuration} onValueChange={setBanDuration}>
                  <SelectTrigger className="h-9 bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white"><SelectValue /></SelectTrigger>
                  <SelectContent className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)]">
                    <SelectItem value="7d">7 Days</SelectItem>
                    <SelectItem value="30d">30 Days</SelectItem>
                    <SelectItem value="permanent">Permanent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-xs text-[hsl(0,0%,60%)] mb-1 block">Reason</label>
                <Textarea className="bg-[hsl(0,0%,12%)] border-[hsl(0,0%,20%)] text-white" rows={3} placeholder="Reason for ban..." value={banReason} onChange={e => setBanReason(e.target.value)} />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1 bg-red-600 text-white hover:bg-red-700" onClick={banUserWithReason}>Ban User</Button>
                <Button variant="outline" className="border-[hsl(0,0%,20%)] text-[hsl(0,0%,60%)]" onClick={() => setBanDialogOpen(false)}>Cancel</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
