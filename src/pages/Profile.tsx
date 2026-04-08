import { useState, useEffect, useRef, useCallback, memo } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Settings, LogOut, Edit, Share2, Gift, Video, Heart, Users,
  ChevronRight, Crown, Shield, MapPin, Calendar, Star, Eye, Bookmark,
  Award, Wallet, Copy, Check, BadgeCheck, Camera, Film,
  HelpCircle, Globe, Flag, Bell, CreditCard, MoreVertical, X,
  History, Library, Play, Plus, Trash2, ListVideo
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { VideoThumbnail } from "@/components/video/VideoThumbnail";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ROLE_LABELS } from "@/lib/constants";
import defaultBanner from "@/assets/default-banner.jpg";

// Horizontal video shelf
const VideoShelf = memo(function VideoShelf({ title, userId, sortBy, navigate }: { title: string; userId: string; sortBy: "recent" | "popular"; navigate: (path: string) => void }) {
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      let q = supabase.from("news").select("id, caption, thumbnail_url, video_url, views, likes, created_at").eq("reporter_id", userId).eq("status", "approved");
      if (sortBy === "popular") q = q.order("views", { ascending: false });
      else q = q.order("created_at", { ascending: false });
      const { data } = await q.limit(10);
      setVideos(data || []);
      setLoading(false);
    };
    fetch();
  }, [userId, sortBy]);

  if (loading) return (
    <div className="px-4 mb-6">
      <div className="shimmer h-5 w-32 rounded mb-3" />
      <div className="flex gap-3 overflow-hidden">
        {[1, 2, 3].map(i => <div key={i} className="shimmer w-[200px] aspect-video rounded-xl shrink-0" />)}
      </div>
    </div>
  );

  if (videos.length === 0) return null;

  return (
    <div className="mb-6">
      <h3 className="px-4 text-base font-bold mb-2">{title}</h3>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-1">
        {videos.map(v => (
          <div key={v.id} className="shrink-0 w-[200px] sm:w-[240px]">
            <VideoThumbnail
              thumbnailUrl={v.thumbnail_url}
              videoUrl={v.video_url}
              className="rounded-xl mb-2"
              onClick={() => navigate(`/news/${v.id}`)}
            />
            <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{v.caption?.split("\n\n")[0]}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">{v.views || 0} views • {formatDistanceToNow(new Date(v.created_at), { addSuffix: false })}</p>
          </div>
        ))}
      </div>
    </div>
  );
});

// Reels grid
const ReelsGrid = memo(function ReelsGrid({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("reels").select("id, title, thumbnail_url, video_url, views, likes").eq("user_id", userId).order("created_at", { ascending: false }).limit(30);
      setReels(data || []);
      setLoading(false);
    };
    fetch();
  }, [userId]);

  if (loading) return <div className="grid grid-cols-3 gap-0.5 px-0.5">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="aspect-[9/16] shimmer rounded-sm" />)}</div>;

  if (reels.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Film className="w-12 h-12 text-muted-foreground/40 mb-3" />
      <p className="text-sm text-muted-foreground">No reels yet</p>
      <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => navigate("/upload-reel")}>
        <Plus className="w-4 h-4 mr-1" /> Upload Reel
      </Button>
    </div>
  );

  return (
    <div>
      <div className="flex items-center justify-between px-4 mb-3">
        <span className="text-sm text-muted-foreground">{reels.length} reels</span>
        <Button variant="outline" size="sm" className="h-8 rounded-full text-xs" onClick={() => navigate("/upload-reel")}>
          <Plus className="w-3 h-3 mr-1" /> Upload
        </Button>
      </div>
      <div className="grid grid-cols-3 gap-0.5 px-0.5">
        {reels.map(reel => (
          <div key={reel.id} onClick={() => navigate("/reels")} className="relative aspect-[9/16] bg-muted rounded-sm overflow-hidden cursor-pointer group">
            {reel.thumbnail_url ? (
              <img src={reel.thumbnail_url} alt="" className="w-full h-full object-cover" loading="lazy" />
            ) : (
              <video src={reel.video_url} className="w-full h-full object-cover" preload="metadata" />
            )}
            <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
            <div className="absolute bottom-1 left-1 flex items-center gap-1 text-white text-[10px]">
              <Play className="w-3 h-3" fill="white" /><span>{reel.views || 0}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

// Video grid for Videos tab
const VideosGrid = memo(function VideosGrid({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [videos, setVideos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("news").select("id, caption, thumbnail_url, video_url, views, likes, created_at").eq("reporter_id", userId).eq("status", "approved").order("created_at", { ascending: false }).limit(50);
      setVideos(data || []);
      setLoading(false);
    };
    fetch();
  }, [userId]);

  if (loading) return <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 px-4">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="aspect-video shimmer rounded-xl" />)}</div>;

  if (videos.length === 0) return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <Video className="w-12 h-12 text-muted-foreground/40 mb-3" />
      <p className="text-sm text-muted-foreground">No videos uploaded yet</p>
    </div>
  );

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-4">
      {videos.map(v => (
        <div key={v.id} className="cursor-pointer" onClick={() => navigate(`/news/${v.id}`)}>
          <VideoThumbnail thumbnailUrl={v.thumbnail_url} videoUrl={v.video_url} className="rounded-xl mb-1.5" />
          <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{v.caption?.split("\n\n")[0]}</p>
          <p className="text-[10px] text-muted-foreground mt-0.5">{v.views || 0} views • {formatDistanceToNow(new Date(v.created_at), { addSuffix: false })}</p>
        </div>
      ))}
    </div>
  );
});

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const [activeTab, setActiveTab] = useState<"home" | "videos" | "reels" | "playlists" | "about">("home");
  const [stats, setStats] = useState({ posts: 0, likes: 0, followers: 0, following: 0, reels: 0 });
  const [copied, setCopied] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [postsRes, likesRes, followersRes, followingRes, reelsRes] = await Promise.all([
        supabase.from("news").select("id", { count: "exact", head: true }).eq("reporter_id", user.id),
        supabase.from("news_likes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", user.id),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
        supabase.from("reels").select("id", { count: "exact", head: true }).eq("user_id", user.id),
      ]);
      setStats({ posts: postsRes.count || 0, likes: likesRes.count || 0, followers: followersRes.count || 0, following: followingRes.count || 0, reels: reelsRes.count || 0 });
    };
    fetchStats();
  }, [user]);

  const handleCopyReferral = useCallback(() => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(profile.referral_code);
      setCopied(true);
      toast.success("Referral code copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  }, [profile?.referral_code]);

  const handleSignOut = useCallback(async () => { await signOut(); navigate("/auth"); }, [signOut, navigate]);

  const handleAvatarUpload = useCallback(async (file: File) => {
    if (!user) return;
    setAvatarUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/avatar.${ext}`;
      const { error: uploadError } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("profiles").update({ avatar_url: publicUrl + '?t=' + Date.now() }).eq("id", user.id);
      toast.success("Profile picture updated!");
      refreshProfile();
    } catch (err: any) { toast.error(err.message || "Upload failed"); }
    finally { setAvatarUploading(false); }
  }, [user, refreshProfile]);

  const handleBannerUpload = useCallback(async (file: File) => {
    if (!user) return;
    setBannerUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/banner.${ext}`;
      const { error: uploadError } = await supabase.storage.from("banners").upload(path, file, { upsert: true });
      if (uploadError) throw uploadError;
      const { data: { publicUrl } } = supabase.storage.from("banners").getPublicUrl(path);
      await supabase.from("profiles").update({ banner_url: publicUrl + '?t=' + Date.now() } as any).eq("id", user.id);
      toast.success("Banner updated!");
      refreshProfile();
    } catch (err: any) { toast.error(err.message || "Upload failed"); }
    finally { setBannerUploading(false); }
  }, [user, refreshProfile]);

  if (!user || !profile) {
    return (
      <AppLayout headerTitle="Profile">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <p className="text-muted-foreground mb-4">Please sign in to view your profile</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  const isReporter = ["reporter", "bureau", "state_bureau", "admin"].includes(profile.role);
  const isChannel = profile.role === "channel";
  const hasReferral = ["reporter", "bureau", "state_bureau", "admin"].includes(profile.role);

  const roleConfig: Record<string, { label: string; icon: React.ElementType }> = {
    free: { label: "Free User", icon: Users },
    paid: { label: "Supporter", icon: Crown },
    reporter: { label: "Reporter", icon: Video },
    channel: { label: "Channel", icon: Video },
    bureau: { label: "Bureau Chief", icon: Shield },
    state_bureau: { label: "State Bureau Chief", icon: Shield },
    admin: { label: "Admin", icon: Star },
  };

  const config = roleConfig[profile.role] || roleConfig.free;
  const memberSince = profile.created_at ? formatDistanceToNow(new Date(profile.created_at), { addSuffix: true }) : "recently";
  const bannerUrl = (profile as any).banner_url || defaultBanner;

  const formatCount = (n: number) => {
    if (n >= 100000) return `${(n / 100000).toFixed(1)}L`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return n.toString();
  };

  const moreMenuItems = [
    ...(profile.role === "admin" ? [{ icon: Shield, label: "MSS Studio", action: () => navigate("/admin"), color: "text-news-gold" }] : []),
    ...(profile.role === "state_bureau" ? [{ icon: Shield, label: "State Bureau Panel", action: () => navigate("/state-bureau"), color: "text-news-orange" }] : []),
    ...(profile.role === "bureau" ? [{ icon: Shield, label: "Bureau Panel", action: () => navigate("/bureau"), color: "text-news-purple" }] : []),
    { icon: History, label: "History", action: () => navigate("/library"), color: "text-foreground" },
    { icon: Heart, label: "Liked Videos", action: () => navigate("/library"), color: "text-foreground" },
    { icon: Bookmark, label: "Saved Items", action: () => navigate("/library"), color: "text-foreground" },
    { icon: Play, label: "Your Uploads", action: () => navigate(isChannel ? "/channel-upload" : "/upload"), color: "text-foreground" },
    { icon: Film, label: "Upload Reel", action: () => navigate("/upload-reel"), color: "text-foreground" },
    { icon: Library, label: "Library", action: () => navigate("/library"), color: "text-foreground" },
    ...(hasReferral ? [{ icon: Gift, label: "Referral Dashboard", action: () => navigate("/referrals"), color: "text-primary" }] : []),
    { icon: Globe, label: "Explore & Discover", action: () => navigate("/explore"), color: "text-foreground" },
    { icon: Video, label: "Channels", action: () => navigate("/channels"), color: "text-foreground" },
    ...(profile.role === "free" ? [{ icon: Crown, label: "Upgrade to Supporter", action: () => initiatePayment({ payment_type: "subscription_paid", onSuccess: () => toast.success("You're now a Supporter! 🎉") }), color: "text-accent" }] : []),
    { icon: CreditCard, label: "Subscription", action: () => navigate("/settings/subscription"), color: "text-foreground" },
    ...(hasReferral && profile.referral_code ? [{ icon: Gift, label: `Referral: ${profile.referral_code}`, action: handleCopyReferral, color: "text-primary" }] : []),
    { icon: Trash2, label: "Clear Cache", action: () => {
      if ('caches' in window) caches.keys().then(names => names.forEach(name => caches.delete(name)));
      localStorage.removeItem('sb-tvxuavekxzmkcbfsarcb-auth-token');
      toast.success("Cache cleared!");
      setTimeout(() => window.location.reload(), 1000);
    }, color: "text-foreground" },
    { icon: Bell, label: "Notifications", action: () => navigate("/notifications"), color: "text-foreground" },
    { icon: Settings, label: "Settings", action: () => navigate("/settings"), color: "text-foreground" },
    { icon: HelpCircle, label: "Help & Support", action: () => navigate("/settings/help"), color: "text-foreground" },
    { icon: Flag, label: "Terms & Privacy", action: () => navigate("/settings/terms"), color: "text-foreground" },
    { icon: LogOut, label: "Sign Out", action: handleSignOut, color: "text-destructive" },
  ];

  const tabs = [
    { key: "home" as const, label: "Home" },
    ...(isReporter || isChannel ? [{ key: "videos" as const, label: "Videos" }] : []),
    { key: "reels" as const, label: "Reels" },
    { key: "playlists" as const, label: "Playlists" },
    { key: "about" as const, label: "About" },
  ];

  return (
    <AppLayout headerTitle="" showSearch={false}>
      <div className="pb-24">
        {/* Banner — larger with parallax effect */}
        <div className="relative h-32 sm:h-40 md:h-52 overflow-hidden group/banner">
          <img
            src={bannerUrl}
            alt="Banner"
            className="w-full h-full object-cover transform scale-105"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/70 via-transparent to-transparent" />
          <button
            onClick={() => bannerInputRef.current?.click()}
            disabled={bannerUploading}
            className="absolute top-2 right-2 p-2 rounded-full bg-black/50 opacity-0 group-hover/banner:opacity-100 transition-opacity cursor-pointer z-10"
          >
            <Camera className="w-4 h-4 text-white" />
          </button>
          <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleBannerUpload(e.target.files[0]); }} />
        </div>

        {/* Profile Section — YouTube channel layout */}
        <div className="px-4 py-4">
          <div className="flex items-start gap-4">
            <div className="relative group -mt-12 shrink-0">
              <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-4 border-background shadow-xl ring-2 ring-background">
                <AvatarImage src={profile.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">{profile.full_name.charAt(0)}</AvatarFallback>
              </Avatar>
              <button
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
                className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
              >
                <Camera className="w-5 h-5 text-white" />
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleAvatarUpload(e.target.files[0]); }} />
            </div>

            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">{profile.full_name}</h1>
                {(isReporter || isChannel) && <BadgeCheck className="w-5 h-5 text-accent shrink-0" />}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5 text-sm text-muted-foreground">
                <span>@{profile.username}</span>
                <span>•</span>
                <span>{formatCount(stats.followers)} subscribers</span>
                <span>•</span>
                <span>{stats.posts + stats.reels} videos</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                {config.label}
                {profile.state && <> • {profile.district ? `${profile.district}, ` : ""}{profile.state}</>}
                {(profile as any).employment_id && <> • ID: {(profile as any).employment_id}</>}
              </p>

              <div className="flex items-center gap-2 mt-3">
                <Button size="sm" variant="outline" className="h-8 text-xs rounded-full" onClick={() => navigate("/settings")}>
                  <Edit className="w-3 h-3 mr-1" /> Customize channel
                </Button>
                <Button size="sm" variant="outline" className="h-8 text-xs rounded-full" onClick={() => {
                  const url = `${window.location.origin}/profile/${profile.username}`;
                  navigator.clipboard.writeText(url);
                  toast.success("Profile link copied!");
                }}>
                  <Share2 className="w-3 h-3 mr-1" /> Share
                </Button>
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 rounded-full" onClick={() => setShowMoreMenu(true)}>
                  <MoreVertical className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="sticky top-[52px] z-20 bg-background border-b border-border">
          <div className="flex overflow-x-auto no-scrollbar">
            {tabs.map(tab => (
              <button
                key={tab.key}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "px-5 py-3 text-sm font-medium whitespace-nowrap transition-colors relative",
                  activeTab === tab.key ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab.label}
                {activeTab === tab.key && (
                  <motion.div layoutId="profile-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-foreground rounded-t-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="mt-2">
          {activeTab === "home" && (
            <div className="space-y-2">
              {/* Earnings row for reporters */}
              {isReporter && (
                <div className="px-4 mb-4">
                  <div className="grid grid-cols-3 gap-2">
                    <div className="p-3 rounded-xl bg-card border border-border text-center">
                      <Wallet className="w-4 h-4 mx-auto mb-1 text-news-gold" />
                      <p className="text-lg font-bold">₹{profile.total_earnings || 0}</p>
                      <p className="text-[10px] text-muted-foreground">Earnings</p>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border text-center">
                      <Award className="w-4 h-4 mx-auto mb-1 text-news-green" />
                      <p className="text-lg font-bold">₹{profile.pending_payout || 0}</p>
                      <p className="text-[10px] text-muted-foreground">Pending</p>
                    </div>
                    <div className="p-3 rounded-xl bg-card border border-border text-center">
                      <Eye className="w-4 h-4 mx-auto mb-1 text-accent" />
                      <p className="text-lg font-bold">{formatCount(stats.likes)}</p>
                      <p className="text-[10px] text-muted-foreground">Likes</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Horizontal shelves */}
              {(isReporter || isChannel) && (
                <>
                  <VideoShelf title="Recent uploads" userId={user.id} sortBy="recent" navigate={navigate} />
                  <VideoShelf title="Popular videos" userId={user.id} sortBy="popular" navigate={navigate} />
                </>
              )}

              {/* Quick actions */}
              <div className="px-4">
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
                  <Button variant="outline" size="sm" className="rounded-full shrink-0 text-xs h-8" onClick={() => navigate("/upload-reel")}>
                    <Film className="w-3 h-3 mr-1" /> Upload Reel
                  </Button>
                  {(isReporter || isChannel) && (
                    <Button variant="outline" size="sm" className="rounded-full shrink-0 text-xs h-8" onClick={() => navigate(isChannel ? "/channel-upload" : "/upload")}>
                      <Video className="w-3 h-3 mr-1" /> Upload Video
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="rounded-full shrink-0 text-xs h-8" onClick={() => navigate("/library")}>
                    <Library className="w-3 h-3 mr-1" /> Library
                  </Button>
                </div>
              </div>

              {!isReporter && !isChannel && (
                <div className="flex flex-col items-center justify-center py-16 text-center px-4">
                  <Film className="w-12 h-12 text-muted-foreground/40 mb-3" />
                  <p className="text-sm text-muted-foreground">Upload your first reel to get started</p>
                  <Button variant="outline" size="sm" className="mt-3 rounded-full" onClick={() => navigate("/upload-reel")}>
                    <Plus className="w-4 h-4 mr-1" /> Upload Reel
                  </Button>
                </div>
              )}
            </div>
          )}

          {activeTab === "videos" && (isReporter || isChannel) && (
            <VideosGrid userId={user.id} />
          )}

          {activeTab === "reels" && (
            <ReelsGrid userId={user.id} />
          )}

          {activeTab === "playlists" && (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <ListVideo className="w-12 h-12 text-muted-foreground/40 mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">No playlists yet</p>
              <p className="text-xs text-muted-foreground">Playlists feature coming soon</p>
            </div>
          )}

          {activeTab === "about" && (
            <div className="px-4 py-6 space-y-4">
              <div className="space-y-3">
                <h3 className="text-base font-bold">About</h3>
                <div className="space-y-2 text-sm text-muted-foreground">
                  {profile.state && (
                    <p className="flex items-center gap-2"><MapPin className="w-4 h-4" />{profile.district ? `${profile.district}, ` : ""}{profile.state}</p>
                  )}
                  <p className="flex items-center gap-2"><Calendar className="w-4 h-4" />Joined {memberSince}</p>
                  <p className="flex items-center gap-2"><Star className="w-4 h-4" />{config.label}</p>
                  {profile.category && (
                    <p className="flex items-center gap-2"><Film className="w-4 h-4" />Category: <CategoryBadge category={profile.category} size="sm" /></p>
                  )}
                  {(profile as any).employment_id && (
                    <p className="flex items-center gap-2"><Shield className="w-4 h-4" />Employment ID: {(profile as any).employment_id}</p>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-border">
                <h4 className="text-sm font-bold mb-2">Stats</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Subscribers</p><p className="text-lg font-bold">{formatCount(stats.followers)}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Following</p><p className="text-lg font-bold">{formatCount(stats.following)}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Videos</p><p className="text-lg font-bold">{stats.posts}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Reels</p><p className="text-lg font-bold">{stats.reels}</p></div>
                </div>
              </div>

              {hasReferral && profile.referral_code && (
                <div className="pt-2 border-t border-border">
                  <h4 className="text-sm font-bold mb-2">Referral Program</h4>
                  <div className="p-3 rounded-xl bg-primary/5 border border-primary/20">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-muted-foreground">Your Referral Code</p>
                        <p className="text-lg font-bold font-mono text-primary">{profile.referral_code}</p>
                      </div>
                      <Button size="sm" variant="outline" className="rounded-full" onClick={handleCopyReferral}>
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-2">Reporter referrals: ₹50 • Supporter referrals: ₹150</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* More Menu */}
        <AnimatePresence>
          {showMoreMenu && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowMoreMenu(false)} />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
                className="fixed right-0 top-0 bottom-0 w-[300px] max-w-[85vw] bg-background z-50 shadow-2xl overflow-y-auto"
              >
                <div className="p-4 border-b border-border">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-muted-foreground">Account</span>
                    <button onClick={() => setShowMoreMenu(false)} className="p-1 rounded-full hover:bg-muted"><X className="w-5 h-5" /></button>
                  </div>
                  <div className="flex items-center gap-3">
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={profile.avatar_url || undefined} />
                      <AvatarFallback className="bg-primary/20 text-primary">{profile.full_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{profile.full_name}</p>
                      <p className="text-xs text-muted-foreground truncate">@{profile.username}</p>
                    </div>
                  </div>
                </div>
                <div className="py-2">
                  {moreMenuItems.map((item, i) => {
                    const Icon = item.icon;
                    const isSignOut = item.label === "Sign Out";
                    return (
                      <div key={i}>
                        {(i === 3 || i === 7 || i === moreMenuItems.length - 1) && <div className="my-1 border-t border-border" />}
                        <button
                          onClick={() => { item.action(); setShowMoreMenu(false); }}
                          className={cn("w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-muted/50", isSignOut ? "text-destructive" : "text-foreground")}
                        >
                          <Icon className={cn("w-5 h-5", item.color)} />
                          <span>{item.label}</span>
                          {!isSignOut && <ChevronRight className="w-4 h-4 ml-auto text-muted-foreground" />}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
