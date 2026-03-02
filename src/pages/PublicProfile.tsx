import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Share2, Video, Heart, Users, MapPin, Calendar, Star,
  BadgeCheck, Crown, Shield, UserPlus, UserMinus, ArrowLeft
} from "lucide-react";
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
  const [stats, setStats] = useState({ posts: 0, followers: 0, following: 0, likes: 0 });
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const isReporter = profileData && ["reporter", "bureau", "state_bureau", "admin"].includes(profileData.role);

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
      .select("id, full_name, username, avatar_url, role, state, district, category, created_at")
      .eq("username", username!)
      .maybeSingle();

    if (error || !data) {
      setLoading(false);
      return;
    }

    setProfileData(data as PublicProfileData);

    // Fetch stats
    const [postsRes, followersRes, followingRes] = await Promise.all([
      supabase.from("news").select("id", { count: "exact", head: true }).eq("reporter_id", data.id).eq("status", "approved" as any),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", data.id),
      supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", data.id),
    ]);

    setStats({
      posts: postsRes.count || 0,
      followers: followersRes.count || 0,
      following: followingRes.count || 0,
      likes: 0,
    });
    setLoading(false);
  };

  const checkFollowStatus = async () => {
    if (!user || !profileData) return;
    const { data } = await supabase
      .from("follows")
      .select("id")
      .eq("follower_id", user.id)
      .eq("following_id", profileData.id)
      .maybeSingle();
    setIsFollowing(!!data);
  };

  const handleFollow = async () => {
    if (!user) {
      toast.error("Please sign in to follow");
      navigate("/auth");
      return;
    }
    if (!profileData) return;

    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", profileData.id);
        setIsFollowing(false);
        setStats(prev => ({ ...prev, followers: prev.followers - 1 }));
        toast.success("Unfollowed");
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: profileData.id });
        setIsFollowing(true);
        setStats(prev => ({ ...prev, followers: prev.followers + 1 }));
        toast.success("Following!");

        // Send notification
        await supabase.from("notifications").insert({
          user_id: profileData.id,
          title: "New Follower",
          message: `${user.user_metadata?.full_name || "Someone"} started following you`,
          type: "follow",
        });
      }
    } catch (error: any) {
      toast.error(error.message || "Action failed");
    } finally {
      setFollowLoading(false);
    }
  };

  const handleShare = () => {
    const url = `${window.location.origin}/profile/${username}`;
    if (navigator.share) {
      navigator.share({ title: `${profileData?.full_name} on MSS Newz`, url });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Profile link copied!");
    }
  };

  if (loading) {
    return (
      <AppLayout headerTitle="Profile" showSearch={false}>
        <div className="p-4 space-y-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-20 w-20 rounded-full mx-auto" />
          <Skeleton className="h-6 w-48 mx-auto" />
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
    bureau: { gradient: "from-news-purple to-accent", icon: Shield },
    state_bureau: { gradient: "from-news-orange to-news-gold", icon: Shield },
    admin: { gradient: "from-news-gold to-news-orange", icon: Star },
  };

  const config = roleConfig[profileData.role] || roleConfig.free;
  const memberSince = formatDistanceToNow(new Date(profileData.created_at), { addSuffix: true });
  const isSelf = user?.id === profileData.id;

  return (
    <AppLayout headerTitle={profileData.full_name} showSearch={false}>
      <div className="pb-24">
        {/* Back button */}
        <button onClick={() => navigate(-1)} className="absolute top-3 left-3 z-30 p-2 rounded-full bg-black/40 backdrop-blur-sm">
          <ArrowLeft className="w-4 h-4 text-white" />
        </button>

        {/* Hero */}
        <div className={cn("relative h-32 bg-gradient-to-br", config.gradient)}>
          <div className="absolute inset-0 bg-black/20" />
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm">
            <config.icon className="w-3.5 h-3.5 text-white" />
            <span className="text-[11px] font-semibold text-white">{ROLE_LABELS[profileData.role] || "User"}</span>
          </div>
        </div>

        <div className="px-4 -mt-14 relative z-10">
          <div className="flex items-end gap-4">
            <Avatar className="w-24 h-24 border-4 border-background shadow-elevated">
              <AvatarImage src={profileData.avatar_url || undefined} />
              <AvatarFallback className="bg-primary/20 text-primary text-2xl font-headline">
                {profileData.full_name.charAt(0)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-1.5">
                <h1 className="font-headline text-2xl text-foreground">{profileData.full_name}</h1>
                {isReporter && <BadgeCheck className="w-5 h-5 text-accent" />}
              </div>
              <p className="text-sm text-muted-foreground">@{profileData.username}</p>
            </div>
          </div>

          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            {profileData.state && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {profileData.district ? `${profileData.district}, ` : ""}{profileData.state}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Joined {memberSince}
            </span>
            {profileData.category && <CategoryBadge category={profileData.category} size="sm" />}
          </div>

          {/* Stats */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-3 gap-2 mt-5">
            {[
              { label: "Posts", value: stats.posts },
              { label: "Followers", value: stats.followers },
              { label: "Following", value: stats.following },
            ].map((stat) => (
              <div key={stat.label} className="text-center p-3 rounded-xl bg-card border border-border">
                <p className="font-headline text-xl text-foreground">{stat.value}</p>
                <p className="text-[10px] text-muted-foreground font-medium">{stat.label}</p>
              </div>
            ))}
          </motion.div>

          {/* Action Buttons */}
          {!isSelf && (
            <div className="flex items-center gap-2 mt-4">
              <Button
                className={cn("flex-1", isFollowing ? "bg-muted text-foreground hover:bg-muted/80" : "bg-primary text-primary-foreground")}
                size="sm"
                onClick={handleFollow}
                disabled={followLoading}
              >
                {isFollowing ? <><UserMinus className="w-3.5 h-3.5 mr-1.5" /> Unfollow</> : <><UserPlus className="w-3.5 h-3.5 mr-1.5" /> Follow</>}
              </Button>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share
              </Button>
            </div>
          )}
        </div>

        {/* Posts */}
        {isReporter && (
          <div className="mt-6">
            <h2 className="font-headline text-lg px-4 mb-3">Posts</h2>
            <NewsFeed reporterId={profileData.id} />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
