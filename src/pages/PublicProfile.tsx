import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Share2, Video, Heart, Users, MapPin, Calendar, Star,
  BadgeCheck, Crown, Shield, UserPlus, UserMinus, ArrowLeft, Bell, Film, Play
} from "lucide-react";
import defaultBanner from "@/assets/default-banner.jpg";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { cn } from "@/lib/utils";
import { NewsFeed } from "@/components/news/NewsFeed";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ROLE_LABELS } from "@/lib/constants";

interface PublicProfileData {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  banner_url: string | null;
  role: string;
  state: string | null;
  district: string | null;
  category: string | null;
  created_at: string;
}

export default function PublicProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [profileData, setProfileData] = useState<PublicProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0, reels: 0, subscribers: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"home" | "videos" | "reels" | "about">("home");

  const isReporter = profileData && ["reporter", "bureau", "state_bureau", "admin"].includes(profileData.role);
  const isChannel = profileData?.role === "channel";
  const isContentCreator = isReporter || isChannel;

  useEffect(() => {
    if (!username) return;
    fetchProfile();
  }, [username]);

  useEffect(() => {
    if (!profileData || !user) return;
    checkFollowStatus();
  }, [profileData, user]);

  const fetchProfile = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("profiles")
      .select("id, full_name, username, avatar_url, role, state, district, category, created_at, banner_url")
      .eq("username", username!)
      .maybeSingle();

    if (error || !data) { setLoading(false); return; }
    setProfileData(data as unknown as PublicProfileData);

    const [postsRes, followersRes, followingRes, reelsRes, subsRes] = await Promise.all([
      supabase.from("news").select("id", { count: "exact", head: true }).eq("reporter_id", data.id).eq("status", "approved" as any),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", data.id),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", data.id),
      supabase.from("reels").select("id", { count: "exact", head: true }).eq("user_id", data.id).eq("status", "approved" as any),
      supabase.from("channel_subscriptions").select("id", { count: "exact", head: true }).eq("channel_id", data.id),
    ]);

    setStats({
      posts: postsRes.count || 0,
      followers: followersRes.count || 0,
      following: followingRes.count || 0,
      reels: reelsRes.count || 0,
      subscribers: subsRes.count || 0,
    });

    if (user) {
      const [followRes, subRes] = await Promise.all([
        supabase.from("follows").select("id").eq("follower_id", user.id).eq("following_id", data.id).maybeSingle(),
        supabase.from("channel_subscriptions").select("id").eq("subscriber_id", user.id).eq("channel_id", data.id).maybeSingle(),
      ]);
      setIsFollowing(!!followRes.data);
      setIsSubscribed(!!subRes.data);
    }
    setLoading(false);
  };

  const checkFollowStatus = async () => {
    if (!user || !profileData) return;
    const { data } = await supabase.from("follows").select("id").eq("follower_id", user.id).eq("following_id", profileData.id).maybeSingle();
    setIsFollowing(!!data);
  };

  const handleFollow = async () => {
    if (!user) { toast.error("Please sign in to follow"); navigate("/auth"); return; }
    if (!profileData) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", profileData.id);
        setIsFollowing(false);
        setStats(prev => ({ ...prev, followers: prev.followers - 1 }));
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: profileData.id });
        setIsFollowing(true);
        setStats(prev => ({ ...prev, followers: prev.followers + 1 }));
        await supabase.from("notifications").insert({
          user_id: profileData.id, title: "New Follower",
          message: `${user.user_metadata?.full_name || "Someone"} started following you`, type: "follow",
        });
      }
    } catch (error: any) { toast.error(error.message || "Action failed"); }
    finally { setFollowLoading(false); }
  };

  const handleSubscribe = async () => {
    if (!user) { toast.error("Please sign in"); navigate("/auth"); return; }
    if (!profileData) return;
    try {
      if (isSubscribed) {
        await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", profileData.id);
        setIsSubscribed(false);
        setStats(prev => ({ ...prev, subscribers: prev.subscribers - 1 }));
      } else {
        await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: profileData.id });
        setIsSubscribed(true);
        setStats(prev => ({ ...prev, subscribers: prev.subscribers + 1 }));
        await supabase.from("notifications").insert({
          user_id: profileData.id,
          title: "New Subscriber",
          message: `${user.user_metadata?.full_name || "Someone"} subscribed to your channel`,
          type: "subscribe",
        });
      }
    } catch (error: any) { toast.error(error.message || "Action failed"); }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/profile/${username}`;
    if (navigator.share) navigator.share({ title: `${profileData?.full_name} on MSS Newz`, url });
    else { navigator.clipboard.writeText(url); toast.success("Profile link copied!"); }
  };

  const formatCount = (n: number) => { if (n >= 100000) return `${(n / 100000).toFixed(1)} lakh`; if (n >= 1000) return `${(n / 1000).toFixed(1)}K`; return n.toString(); };

  if (loading) {
    return (
      <AppLayout headerTitle="Profile" showSearch={false}>
        <div className="space-y-0">
          <Skeleton className="h-32 w-full" />
          <div className="px-4 -mt-10 flex items-end gap-4">
            <Skeleton className="h-24 w-24 rounded-full" />
            <div className="flex-1 space-y-2 pb-2">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-32" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!profileData) {
    return (
      <AppLayout headerTitle="Profile" showSearch={false}>
        <div className="flex flex-col items-center justify-center h-[50vh]">
          <p className="text-muted-foreground mb-4">User not found</p>
          <Button onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </AppLayout>
    );
  }

  const roleConfig: Record<string, { gradient: string; icon: React.ElementType }> = {
    free: { gradient: "from-muted to-muted", icon: Users },
    paid: { gradient: "from-accent to-news-purple", icon: Crown },
    reporter: { gradient: "from-primary to-news-orange", icon: Video },
    channel: { gradient: "from-accent to-news-blue", icon: Video },
    bureau: { gradient: "from-news-purple to-accent", icon: Shield },
    state_bureau: { gradient: "from-news-orange to-news-gold", icon: Shield },
    admin: { gradient: "from-news-gold to-news-orange", icon: Star },
  };

  const config = roleConfig[profileData.role] || roleConfig.free;
  const memberSince = formatDistanceToNow(new Date(profileData.created_at), { addSuffix: true });
  const isSelf = user?.id === profileData.id;

  const tabs = [
    { key: "home" as const, label: "Home" },
    ...(isContentCreator ? [{ key: "videos" as const, label: "Videos" }] : []),
    { key: "reels" as const, label: "Reels" },
    { key: "about" as const, label: "About" },
  ];

  return (
    <AppLayout headerTitle={profileData.full_name} showSearch={false}>
      <div className="pb-24">
        {/* Back button */}
        <button onClick={() => navigate(-1)} className="absolute top-3 left-3 z-30 p-2 rounded-full bg-black/40 backdrop-blur-sm">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>

        {/* Banner */}
        <div className="relative h-28 sm:h-36 md:h-44 overflow-hidden">
          <img
            src={profileData.banner_url || defaultBanner}
            alt="Banner"
            className="w-full h-full object-cover"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
        </div>

        {/* Profile Info - YouTube style */}
        <div className="px-4 py-4">
          <div className="flex items-start gap-4">
            <Avatar className="w-20 h-20 sm:w-24 sm:h-24 border-4 border-background shadow-lg -mt-10 shrink-0">
              <AvatarImage src={profileData.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/20 text-primary text-2xl font-bold">{profileData.full_name.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 pt-1">
              <div className="flex items-center gap-1.5">
                <h1 className="text-xl sm:text-2xl font-bold text-foreground truncate">{profileData.full_name}</h1>
                {isContentCreator && <BadgeCheck className="w-5 h-5 text-accent shrink-0" />}
              </div>
              <p className="text-sm text-muted-foreground">
                @{profileData.username} • {formatCount(isChannel ? stats.subscribers : stats.followers)} {isChannel ? "subscribers" : "followers"} • {stats.posts + stats.reels} videos
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {profileData.state && <>{profileData.district ? `${profileData.district}, ` : ""}{profileData.state} • </>}
                {ROLE_LABELS[profileData.role] || "User"}
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          {!isSelf && (
            <div className="flex items-center gap-2 mt-3">
              {/* Subscribe button for channels, Follow for others */}
              {isChannel ? (
                <Button
                  variant={isSubscribed ? "secondary" : "default"}
                  onClick={handleSubscribe}
                  className={cn("rounded-full px-6", !isSubscribed && "bg-foreground text-background hover:bg-foreground/90")}
                  size="sm"
                >
                  {isSubscribed ? <><Bell className="w-4 h-4 mr-1.5" />Subscribed</> : "Subscribe"}
                </Button>
              ) : (
                <Button
                  className={cn("rounded-full px-6", isFollowing ? "bg-muted text-foreground hover:bg-muted/80" : "bg-foreground text-background hover:bg-foreground/90")}
                  size="sm"
                  onClick={handleFollow}
                  disabled={followLoading}
                >
                  {isFollowing ? <><UserMinus className="w-3.5 h-3.5 mr-1.5" /> Following</> : <><UserPlus className="w-3.5 h-3.5 mr-1.5" /> Follow</>}
                </Button>
              )}
              <Button variant="outline" size="sm" className="rounded-full" onClick={handleShare}>
                <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share
              </Button>
            </div>
          )}
        </div>

        {/* YouTube-style Tabs */}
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
                  <motion.div layoutId="public-profile-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-foreground rounded-t-full" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="mt-2">
          {activeTab === "home" && isContentCreator && (
            <NewsFeed reporterId={profileData.id} variant="grid" />
          )}

          {activeTab === "home" && !isContentCreator && (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Film className="w-12 h-12 text-muted-foreground/40 mb-3" />
              <p className="text-sm text-muted-foreground">No content yet</p>
            </div>
          )}

          {activeTab === "videos" && isContentCreator && (
            <NewsFeed reporterId={profileData.id} variant="grid" />
          )}

          {activeTab === "reels" && <PublicReelsGrid userId={profileData.id} />}

          {activeTab === "about" && (
            <div className="px-4 py-6 space-y-4">
              <h3 className="text-base font-bold">About</h3>
              <div className="space-y-2 text-sm text-muted-foreground">
                {profileData.state && (
                  <p className="flex items-center gap-2"><MapPin className="w-4 h-4" />{profileData.district ? `${profileData.district}, ` : ""}{profileData.state}</p>
                )}
                <p className="flex items-center gap-2"><Calendar className="w-4 h-4" />Joined {memberSince}</p>
                <p className="flex items-center gap-2"><Star className="w-4 h-4" />{ROLE_LABELS[profileData.role] || "User"}</p>
                {profileData.category && (
                  <p className="flex items-center gap-2"><Film className="w-4 h-4" />Category: <CategoryBadge category={profileData.category} size="sm" /></p>
                )}
              </div>
              <div className="pt-2 border-t border-border">
                <h4 className="text-sm font-bold mb-2">Stats</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">{isChannel ? "Subscribers" : "Followers"}</p><p className="text-lg font-bold">{isChannel ? stats.subscribers : stats.followers}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Following</p><p className="text-lg font-bold">{stats.following}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Videos</p><p className="text-lg font-bold">{stats.posts}</p></div>
                  <div className="p-3 rounded-lg bg-muted/50"><p className="text-xs text-muted-foreground">Reels</p><p className="text-lg font-bold">{stats.reels}</p></div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}

function PublicReelsGrid({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase.from("reels").select("id, title, thumbnail_url, video_url, views, likes")
        .eq("user_id", userId).eq("status", "approved" as any).order("created_at", { ascending: false }).limit(30);
      setReels(data || []);
      setLoading(false);
    };
    fetch();
  }, [userId]);

  if (loading) return <div className="grid grid-cols-3 gap-0.5 px-0.5">{[1,2,3,4,5,6].map(i => <div key={i} className="aspect-[9/16] shimmer rounded-sm" />)}</div>;
  if (reels.length === 0) return <div className="flex flex-col items-center justify-center py-16"><Film className="w-12 h-12 text-muted-foreground/40 mb-3" /><p className="text-sm text-muted-foreground">No reels yet</p></div>;

  return (
    <div className="grid grid-cols-3 gap-0.5 px-0.5">
      {reels.map(reel => (
        <div key={reel.id} onClick={() => navigate("/reels")} className="relative aspect-[9/16] bg-muted rounded-sm overflow-hidden cursor-pointer group">
          {reel.thumbnail_url ? <img src={reel.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <video src={reel.video_url} className="w-full h-full object-cover" preload="metadata" />}
          <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
          <div className="absolute bottom-1 left-1 flex items-center gap-1 text-white text-[10px]">
            <Play className="w-3 h-3" fill="white" /><span>{reel.views || 0}</span>
          </div>
        </div>
      ))}
    </div>
  );
}