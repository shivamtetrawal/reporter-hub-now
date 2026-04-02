import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Settings, LogOut, Edit, Share2, Gift, TrendingUp, Video, Heart, Users,
  ChevronRight, Crown, Shield, MapPin, Calendar, Star, Eye, Bookmark,
  Award, Wallet, Copy, Check, BadgeCheck, Camera, ImageIcon
} from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { useRazorpay } from "@/hooks/useRazorpay";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { NewsFeed } from "@/components/news/NewsFeed";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ROLE_LABELS, REFERRAL_PAYOUTS } from "@/lib/constants";

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, profile, refreshProfile } = useAuth();
  const { initiatePayment, processing } = useRazorpay();
  const [activeTab, setActiveTab] = useState<"posts" | "liked" | "saved">("posts");
  const [stats, setStats] = useState({ posts: 0, likes: 0, followers: 0, following: 0, views: 0 });
  const [copied, setCopied] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!user) return;
    const fetchStats = async () => {
      const [postsRes, likesRes, followersRes, followingRes] = await Promise.all([
        supabase.from("news").select("id", { count: "exact", head: true }).eq("reporter_id", user.id),
        supabase.from("news_likes").select("id", { count: "exact", head: true }).eq("user_id", user.id),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", user.id),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("follower_id", user.id),
      ]);
      setStats({ posts: postsRes.count || 0, likes: likesRes.count || 0, followers: followersRes.count || 0, following: followingRes.count || 0, views: 0 });
    };
    fetchStats();
  }, [user]);

  const handleCopyReferral = () => {
    if (profile?.referral_code) {
      navigator.clipboard.writeText(profile.referral_code);
      setCopied(true);
      toast.success("Referral code copied!");
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSignOut = async () => { await signOut(); navigate("/auth"); };
  const { signOut } = useAuth();

  // Upload profile picture
  const handleAvatarUpload = async (file: File) => {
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
    } catch (err: any) {
      toast.error(err.message || "Upload failed");
    } finally { setAvatarUploading(false); }
  };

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

  const roleConfig: Record<string, { gradient: string; label: string; icon: React.ElementType }> = {
    free: { gradient: "from-muted to-muted", label: "Free User", icon: Users },
    paid: { gradient: "from-accent to-news-purple", label: "Supporter", icon: Crown },
    reporter: { gradient: "from-primary to-news-orange", label: "Reporter", icon: Video },
    channel: { gradient: "from-accent to-news-blue", label: "Channel", icon: Video },
    bureau: { gradient: "from-news-purple to-accent", label: "Bureau Chief", icon: Shield },
    state_bureau: { gradient: "from-news-orange to-news-gold", label: "State Bureau Chief", icon: Shield },
    admin: { gradient: "from-news-gold to-news-orange", label: "Admin", icon: Star },
  };

  const config = roleConfig[profile.role] || roleConfig.free;
  const RoleIcon = config.icon;
  const memberSince = profile.created_at ? formatDistanceToNow(new Date(profile.created_at), { addSuffix: true }) : "recently";
  const adVideosMonth = (profile as any).ad_videos_month || 0;
  const quotaProgress = Math.min((adVideosMonth / 10) * 100, 100);

  const getReferralDescription = () => {
    switch (profile.role) {
      case "reporter": return "Earn ₹50 per reporter referral, ₹150 per supporter referral";
      case "bureau": return "Earn ₹150 per reporter referral, ₹100 auto-commission on district referrals, ₹150 per supporter referral";
      case "state_bureau": return "Earn ₹300 per reporter referral, ₹150 auto-commission on state referrals, ₹150 per supporter referral";
      case "admin": return "View and manage all referral payouts";
      default: return "";
    }
  };

  return (
    <AppLayout headerTitle="Profile" showSearch={false}>
      <div className="pb-24">
        {/* Hero Cover with Gradient */}
        <div className={cn("relative h-36 bg-gradient-to-br", config.gradient, "overflow-hidden")}>
          <div className="absolute inset-0 bg-black/20 backdrop-blur-[1px]" />
          <div className="absolute inset-0 opacity-20">
            <div className="absolute top-4 right-8 w-24 h-24 rounded-full bg-white/20 blur-2xl" />
            <div className="absolute bottom-2 left-12 w-32 h-32 rounded-full bg-white/10 blur-3xl" />
          </div>
          <div className="absolute bottom-3 right-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-sm">
            <RoleIcon className="w-3.5 h-3.5 text-white" />
            <span className="text-[11px] font-semibold text-white">{config.label}</span>
          </div>
        </div>

        {/* Profile Info */}
        <div className="px-4 -mt-14 relative z-10">
          <div className="flex items-end gap-4">
            <div className="relative group">
              <div className="gradient-ring">
                <Avatar className="w-24 h-24 border-4 border-background shadow-elevated">
                  <AvatarImage src={profile.avatar_url || undefined} />
                  <AvatarFallback className="bg-primary/20 text-primary text-2xl font-headline">{profile.full_name.charAt(0)}</AvatarFallback>
                </Avatar>
              </div>
              {/* Camera overlay for upload */}
              <button
                onClick={() => avatarInputRef.current?.click()}
                disabled={avatarUploading}
                className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity"
              >
                <Camera className="w-6 h-6 text-white" />
              </button>
              <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleAvatarUpload(e.target.files[0]); }} />
            </div>
            <div className="flex-1 pb-1">
              <div className="flex items-center gap-1.5">
                <h1 className="font-headline text-xl sm:text-2xl text-foreground">{profile.full_name}</h1>
                {(isReporter || isChannel) && <BadgeCheck className="w-5 h-5 text-accent" />}
              </div>
              <p className="text-sm text-muted-foreground">@{profile.username}</p>
              {(profile as any).employment_id && (
                <p className="text-[10px] text-primary font-mono font-semibold">ID: {(profile as any).employment_id}</p>
              )}
            </div>
          </div>

          {/* Location & Member */}
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground flex-wrap">
            {profile.state && (
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {profile.district ? `${profile.district}, ` : ""}{profile.state}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              Joined {memberSince}
            </span>
            {profile.category && <CategoryBadge category={profile.category} size="sm" />}
          </div>

          {/* Stats Row */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="grid grid-cols-4 gap-2 mt-5">
            {[
              { label: "Posts", value: stats.posts, icon: Video },
              { label: "Followers", value: stats.followers, icon: Users },
              { label: "Following", value: stats.following, icon: Heart },
              { label: "Likes", value: stats.likes, icon: Star },
            ].map((stat, idx) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + (idx * 0.05) }}
                className="text-center p-2 sm:p-3 rounded-xl glass-card"
              >
                <stat.icon className="w-4 h-4 mx-auto mb-1 text-primary/70" />
                <p className="font-headline text-lg sm:text-xl text-foreground">{stat.value}</p>
                <p className="text-[10px] text-muted-foreground font-medium">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 mt-4">
            <Button variant="outline" size="sm" className="flex-1" onClick={() => navigate("/settings")}>
              <Edit className="w-3.5 h-3.5 mr-1.5" /> Edit Profile
            </Button>
            <Button variant="outline" size="sm" className="flex-1" onClick={() => {
              const url = `${window.location.origin}/profile/${profile.username}`;
              navigator.clipboard.writeText(url);
              toast.success("Profile link copied!");
            }}>
              <Share2 className="w-3.5 h-3.5 mr-1.5" /> Share
            </Button>
          </div>
        </div>

        <Separator className="my-5" />

        {/* Reporter Dashboard */}
        {isReporter && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="px-4 mb-5">
            <h2 className="font-headline text-lg mb-3 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-news-gold" />
              {ROLE_LABELS[profile.role] || "Reporter"} Dashboard
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <Card className="border-border bg-card"><CardContent className="p-3 sm:p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-news-gold/15 flex items-center justify-center"><Wallet className="w-5 h-5 text-news-gold" /></div><div><p className="text-xl font-headline text-foreground">₹{profile.total_earnings || 0}</p><p className="text-[10px] text-muted-foreground">Total Earnings</p></div></div></CardContent></Card>
              <Card className="border-border bg-card"><CardContent className="p-3 sm:p-4"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-news-green/15 flex items-center justify-center"><Award className="w-5 h-5 text-news-green" /></div><div><p className="text-xl font-headline text-foreground">₹{profile.pending_payout || 0}</p><p className="text-[10px] text-muted-foreground">Pending Payout</p></div></div></CardContent></Card>
            </div>

            {profile.role === "reporter" && (
              <Card className="border-border bg-card mt-3"><CardContent className="p-4"><div className="flex items-center justify-between mb-2"><span className="text-sm font-medium">Monthly Ad Quota</span><span className="text-xs text-muted-foreground">{adVideosMonth}/10 videos</span></div><Progress value={quotaProgress} className="h-2" /><p className="text-[10px] text-muted-foreground mt-1.5">Upload up to 10 paid boost videos per month</p></CardContent></Card>
            )}

            {hasReferral && profile.referral_code && (
              <Card className="border-border bg-card mt-3"><CardContent className="p-4"><div className="flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center"><Gift className="w-5 h-5 text-primary" /></div><div><p className="text-sm font-medium">Referral Code</p><p className="text-xs text-muted-foreground font-mono">{profile.referral_code}</p></div></div><Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleCopyReferral}>{copied ? <Check className="w-4 h-4 text-news-green" /> : <Copy className="w-4 h-4" />}</Button></div><p className="text-[10px] text-muted-foreground mt-2">{getReferralDescription()}</p></CardContent></Card>
            )}
          </motion.div>
        )}

        {/* Media Hub Quick Access */}
        <div className="px-4 mb-5">
          <h2 className="text-sm font-bold mb-3 flex items-center gap-2">
            <Video className="w-4 h-4 text-primary" /> Your Media Hub
          </h2>
          <div className="grid grid-cols-4 gap-2">
            {[
              { icon: Eye, label: "History", path: "/library", color: "text-accent" },
              { icon: Heart, label: "Liked", path: "/library", color: "text-primary" },
              { icon: Bookmark, label: "Saved", path: "/library", color: "text-news-gold" },
              { icon: Video, label: "Uploads", path: isChannel ? "/channel-upload" : "/upload", color: "text-news-green" },
            ].map((item, i) => (
              <motion.button
                key={item.label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.05 }}
                onClick={() => navigate(item.path)}
                className="flex flex-col items-center gap-1 p-3 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors"
              >
                <item.icon className={cn("w-5 h-5", item.color)} />
                <span className="text-[10px] font-medium text-muted-foreground">{item.label}</span>
              </motion.button>
            ))}
          </div>
        </div>

        <Separator className="mb-5" />

        {/* Quick Links */}
        <div className="px-4 space-y-1.5 mb-5">
          {profile.role === "free" && (
            <motion.button initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} onClick={() => initiatePayment({ payment_type: "subscription_paid", onSuccess: () => toast.success("You're now a Supporter! 🎉") })} disabled={processing} className="w-full flex items-center justify-between p-4 rounded-xl bg-gradient-to-r from-accent to-news-purple disabled:opacity-50">
              <div className="flex items-center gap-3"><Crown className="w-5 h-5 text-white" /><div className="text-left"><span className="font-semibold text-white text-sm">{processing ? "Processing..." : "Upgrade to Supporter"}</span><p className="text-[10px] text-white/70">Ad-free experience for ₹560/year</p></div></div>
              <ChevronRight className="w-5 h-5 text-white/70" />
            </motion.button>
          )}

          {profile.role === "admin" && (
            <button onClick={() => navigate("/admin")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-news-gold/15 flex items-center justify-center"><Shield className="w-4 h-4 text-news-gold" /></div><span className="font-medium text-sm">Admin Panel</span></div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          {profile.role === "state_bureau" && (
            <button onClick={() => navigate("/state-bureau")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-news-orange/15 flex items-center justify-center"><Shield className="w-4 h-4 text-news-orange" /></div><span className="font-medium text-sm">State Bureau Panel</span></div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          {profile.role === "bureau" && (
            <button onClick={() => navigate("/bureau")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
              <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-news-purple/15 flex items-center justify-center"><Shield className="w-4 h-4 text-news-purple" /></div><span className="font-medium text-sm">Bureau Panel</span></div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </button>
          )}

          <button onClick={() => navigate("/explore")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-accent/15 flex items-center justify-center"><ImageIcon className="w-4 h-4 text-accent" /></div><span className="font-medium text-sm">Explore & Discover</span></div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>

          <button onClick={() => navigate("/channels")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-primary/15 flex items-center justify-center"><Video className="w-4 h-4 text-primary" /></div><span className="font-medium text-sm">Channels</span></div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>

          <button onClick={() => navigate("/settings")} className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border hover:bg-muted/50 transition-colors">
            <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-muted flex items-center justify-center"><Settings className="w-4 h-4 text-muted-foreground" /></div><span className="font-medium text-sm">Settings</span></div>
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          </button>

          <button onClick={handleSignOut} className="w-full flex items-center justify-between p-4 rounded-xl bg-destructive/5 border border-destructive/10 hover:bg-destructive/10 transition-colors">
            <div className="flex items-center gap-3"><div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center"><LogOut className="w-4 h-4 text-destructive" /></div><span className="font-medium text-sm text-destructive">Sign Out</span></div>
          </button>
        </div>

        {/* Posts Tabs */}
        {isReporter && (
          <>
            <div className="flex border-b border-border">
              {[
                { key: "posts" as const, label: "Posts", icon: Video },
                { key: "liked" as const, label: "Liked", icon: Heart },
              ].map(tab => (
                <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={cn("flex-1 py-3 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors relative", activeTab === tab.key ? "text-foreground" : "text-muted-foreground")}>
                  <tab.icon className="w-4 h-4" /> {tab.label}
                  {activeTab === tab.key && <motion.div layoutId="profile-tab" className="absolute bottom-0 inset-x-0 h-0.5 bg-foreground rounded-t-full" />}
                </button>
              ))}
            </div>
            <NewsFeed reporterId={user?.id} variant="grid" />
          </>
        )}
      </div>
    </AppLayout>
  );
}
