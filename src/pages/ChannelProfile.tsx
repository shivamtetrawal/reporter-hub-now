import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Users, Play, Image, FileText, Heart, Eye, Share2, Loader2, Grid3X3, List, Bell, Camera, ImageIcon } from "lucide-react";
import defaultBanner from "@/assets/default-banner.jpg";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface ChannelPost {
  id: string; post_type: string; title: string; description: string | null;
  video_url: string | null; image_urls: string[] | null; content: string | null;
  views: number; likes: number; created_at: string; status: string;
}

function VideoThumbnail({ src, className }: { src: string; className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <div className={cn("relative overflow-hidden bg-black", className)}
      onMouseEnter={() => { videoRef.current?.play().catch(() => {}); setPlaying(true); }}
      onMouseLeave={() => { if (videoRef.current) { videoRef.current.pause(); videoRef.current.currentTime = 0; } setPlaying(false); }}>
      <video ref={videoRef} src={src} className="w-full h-full object-cover" preload="metadata" muted loop playsInline />
      {!playing && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
            <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChannelProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const [channel, setChannel] = useState<any>(null);
  const [posts, setPosts] = useState<ChannelPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const viewedPosts = useRef<Set<string>>(new Set());
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const isOwner = user?.id === channel?.id;

  useEffect(() => {
    if (!username) return;
    const fetch = async () => {
      setLoading(true);
      const { data: profile } = await supabase.from("profiles").select("*").eq("username", username).eq("role", "channel" as any).maybeSingle();
      if (!profile) { setLoading(false); return; }
      setChannel(profile);
      const [postsRes, subsRes] = await Promise.all([
        supabase.from("channel_posts").select("*").eq("channel_id", profile.id).eq("status", "approved" as any).order("created_at", { ascending: false }),
        supabase.from("channel_subscriptions").select("id", { count: "exact", head: true }).eq("channel_id", profile.id),
      ]);
      setPosts(postsRes.data || []); setSubscriberCount(subsRes.count || 0);
      if (user) {
        const { data: sub } = await supabase.from("channel_subscriptions").select("id").eq("subscriber_id", user.id).eq("channel_id", profile.id).maybeSingle();
        setIsSubscribed(!!sub);
        const postIds = (postsRes.data || []).map(p => p.id);
        if (postIds.length > 0) {
          const { data: likes } = await supabase.from("channel_post_likes").select("post_id").eq("user_id", user.id).in("post_id", postIds);
          if (likes) setLikedPosts(new Set(likes.map(l => l.post_id)));
        }
      }
      setLoading(false);
    };
    fetch();
  }, [username, user]);

  const toggleSubscribe = async () => {
    if (!user || !channel) { toast.error("Please sign in"); return; }
    if (isSubscribed) {
      await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", channel.id);
      setIsSubscribed(false); setSubscriberCount(prev => prev - 1);
    } else {
      await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: channel.id });
      setIsSubscribed(true); setSubscriberCount(prev => prev + 1);
      await supabase.from("notifications").insert({
        user_id: channel.id,
        title: "New Subscriber",
        message: `${user.user_metadata?.full_name || "Someone"} subscribed to your channel`,
        type: "subscribe",
      });
    }
  };

  const toggleLike = async (postId: string) => {
    if (!user) { toast.error("Please sign in"); return; }
    if (likedPosts.has(postId)) {
      await supabase.from("channel_post_likes").delete().eq("user_id", user.id).eq("post_id", postId);
      setLikedPosts(prev => { const n = new Set(prev); n.delete(postId); return n; });
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: p.likes - 1 } : p));
    } else {
      await supabase.from("channel_post_likes").insert({ user_id: user.id, post_id: postId });
      setLikedPosts(prev => new Set(prev).add(postId));
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: p.likes + 1 } : p));
    }
  };

  const handlePostView = async (postId: string) => {
    if (!viewedPosts.current.has(postId)) { viewedPosts.current.add(postId); await supabase.rpc("increment_channel_post_views" as any, { post_id: postId }); }
  };

  const shareChannel = () => {
    const url = `${window.location.origin}/channel/${username}`;
    if (navigator.share) navigator.share({ title: channel?.full_name, url });
    else { navigator.clipboard.writeText(url); toast.success("Link copied!"); }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!user || !channel) return;
    setAvatarUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/avatar.${ext}`;
      const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path);
      await supabase.from("profiles").update({ avatar_url: publicUrl + '?t=' + Date.now() }).eq("id", user.id);
      setChannel((prev: any) => ({ ...prev, avatar_url: publicUrl + '?t=' + Date.now() }));
      toast.success("Channel logo updated!");
      refreshProfile();
    } catch (err: any) { toast.error(err.message || "Upload failed"); }
    finally { setAvatarUploading(false); }
  };

  const handleBannerUpload = async (file: File) => {
    if (!user || !channel) return;
    setBannerUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const path = `${user.id}/banner.${ext}`;
      const { error } = await supabase.storage.from("banners").upload(path, file, { upsert: true });
      if (error) throw error;
      const { data: { publicUrl } } = supabase.storage.from("banners").getPublicUrl(path);
      await supabase.from("profiles").update({ banner_url: publicUrl + '?t=' + Date.now() } as any).eq("id", user.id);
      setChannel((prev: any) => ({ ...prev, banner_url: publicUrl + '?t=' + Date.now() }));
      toast.success("Banner updated!");
      refreshProfile();
    } catch (err: any) { toast.error(err.message || "Upload failed"); }
    finally { setBannerUploading(false); }
  };

  const formatCount = (count: number) => { if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`; if (count >= 1000) return `${(count / 1000).toFixed(1)}K`; return count.toString(); };

  if (loading) return (
    <AppLayout headerTitle="Channel">
      <div className="space-y-4 p-4">
        <div className="shimmer w-full h-32 sm:h-48 rounded-xl" />
        <div className="flex items-center gap-4">
          <div className="shimmer w-20 h-20 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="shimmer h-5 w-40 rounded" />
            <div className="shimmer h-4 w-24 rounded" />
          </div>
        </div>
        <div className="flex gap-6">
          <div className="shimmer h-10 w-20 rounded" />
          <div className="shimmer h-10 w-20 rounded" />
          <div className="shimmer h-10 w-20 rounded" />
        </div>
      </div>
    </AppLayout>
  );
  if (!channel) return <AppLayout headerTitle="Channel"><div className="flex flex-col items-center justify-center py-20"><p className="text-muted-foreground">Channel not found</p><Button variant="outline" className="mt-4" onClick={() => navigate("/channels")}>Browse Channels</Button></div></AppLayout>;

  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);

  return (
    <AppLayout headerTitle={channel.full_name}>
      {/* YouTube-style Banner */}
      <div className="h-28 sm:h-32 md:h-44 relative group/banner overflow-hidden">
        <img
          src={channel.banner_url || defaultBanner}
          alt="Banner"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent" />
        {isOwner && (
          <>
            <button onClick={() => bannerInputRef.current?.click()} disabled={bannerUploading}
              className="absolute top-2 right-2 p-2 rounded-full bg-black/50 opacity-0 group-hover/banner:opacity-100 transition-opacity cursor-pointer z-10">
              <Camera className="w-4 h-4 text-white" />
            </button>
            <input ref={bannerInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleBannerUpload(e.target.files[0]); }} />
          </>
        )}
      </div>

      {/* Channel Info */}
      <div className="max-w-5xl mx-auto px-3 sm:px-4 pb-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 -mt-8 sm:-mt-10">
          <div className="relative group">
            <Avatar className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 border-4 border-background shadow-xl ring-2 ring-background">
              <AvatarImage src={channel.avatar_url || ""} />
              <AvatarFallback className="bg-muted text-2xl sm:text-3xl font-bold">{channel.full_name[0]}</AvatarFallback>
            </Avatar>
            {isOwner && (
              <>
                <button onClick={() => avatarInputRef.current?.click()} disabled={avatarUploading}
                  className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center cursor-pointer transition-opacity">
                  <Camera className="w-6 h-6 text-white" />
                </button>
                <input ref={avatarInputRef} type="file" accept="image/*" className="hidden" onChange={e => { if (e.target.files?.[0]) handleAvatarUpload(e.target.files[0]); }} />
              </>
            )}
          </div>
          <div className="flex-1 min-w-0 pt-1 sm:pt-2">
            <h1 className="text-lg sm:text-xl md:text-2xl font-bold truncate">{channel.full_name}</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              @{channel.username} • {formatCount(subscriberCount)} subscribers • {posts.length} videos
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button size="icon" variant="secondary" className="rounded-full" onClick={shareChannel}><Share2 className="w-4 h-4" /></Button>
            {user?.id !== channel.id && (
              <Button variant={isSubscribed ? "secondary" : "default"} onClick={toggleSubscribe} className={cn("rounded-full px-5 sm:px-6", !isSubscribed && "bg-foreground text-background hover:bg-foreground/90")}>
                {isSubscribed ? <><Bell className="w-4 h-4 mr-1.5" />Subscribed</> : "Subscribe"}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Separator />

      {/* Posts */}
      <div className="max-w-5xl mx-auto p-3 sm:p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <h2 className="font-bold text-sm sm:text-base">Videos</h2>
            <span className="text-xs sm:text-sm text-muted-foreground">{formatCount(totalViews)} total views</span>
          </div>
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-md", viewMode === "grid" && "bg-background shadow-sm")} onClick={() => setViewMode("grid")}><Grid3X3 className="w-4 h-4" /></Button>
            <Button variant="ghost" size="icon" className={cn("h-8 w-8 rounded-md", viewMode === "list" && "bg-background shadow-sm")} onClick={() => setViewMode("list")}><List className="w-4 h-4" /></Button>
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20"><Play className="w-16 h-16 text-muted-foreground mb-3" /><p className="text-muted-foreground">No posts yet</p></div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
            {posts.map((post, i) => (
              <motion.div key={post.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.02 }} onViewportEnter={() => handlePostView(post.id)}>
                <div className="group cursor-pointer" onClick={() => navigate(`/channel-post/${post.id}`)}>
                  <div className="rounded-xl overflow-hidden">
                    {post.post_type === "video" && post.video_url ? (
                      <VideoThumbnail src={post.video_url} className="aspect-video" />
                    ) : post.post_type === "image" && post.image_urls?.[0] ? (
                      <div className="aspect-video bg-muted overflow-hidden"><img src={post.image_urls[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /></div>
                    ) : (
                      <div className="aspect-video bg-muted flex items-center justify-center"><FileText className="w-8 h-8 text-muted-foreground" /></div>
                    )}
                  </div>
                  <div className="pt-2">
                    <h3 className="text-xs font-medium line-clamp-2 leading-4">{post.title}</h3>
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                      <span>{formatCount(post.views)} views</span>
                      <button onClick={e => { e.stopPropagation(); toggleLike(post.id); }} className={cn("flex items-center gap-0.5", likedPosts.has(post.id) ? "text-primary" : "")}>
                        <Heart className={cn("w-3 h-3", likedPosts.has(post.id) && "fill-current")} /> {post.likes}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post, i) => (
              <motion.div key={post.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.02 }} onViewportEnter={() => handlePostView(post.id)}>
                <div className="flex gap-3 group cursor-pointer rounded-xl hover:bg-muted/30 p-2 transition-colors" onClick={() => navigate(`/channel-post/${post.id}`)}>
                  <div className="w-32 sm:w-40 md:w-60 shrink-0 rounded-xl overflow-hidden">
                    {post.post_type === "video" && post.video_url ? (
                      <VideoThumbnail src={post.video_url} className="aspect-video" />
                    ) : post.post_type === "image" && post.image_urls?.[0] ? (
                      <div className="aspect-video bg-muted"><img src={post.image_urls[0]} alt="" className="w-full h-full object-cover" /></div>
                    ) : (
                      <div className="aspect-video bg-muted flex items-center justify-center"><FileText className="w-6 h-6 text-muted-foreground" /></div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0 py-1">
                    <h3 className="font-medium text-sm line-clamp-2 mb-1">{post.title}</h3>
                    {post.description && <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{post.description}</p>}
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span>{formatCount(post.views)} views</span>
                      <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                      <button onClick={e => { e.stopPropagation(); toggleLike(post.id); }} className={cn("flex items-center gap-0.5", likedPosts.has(post.id) ? "text-primary" : "")}>
                        <Heart className={cn("w-3 h-3", likedPosts.has(post.id) && "fill-current")} /> {post.likes}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
