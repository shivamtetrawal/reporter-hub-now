import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Users, Play, Image, FileText, Heart, Eye, Share2, Loader2, Grid3X3, List } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface ChannelPost {
  id: string;
  post_type: string;
  title: string;
  description: string | null;
  video_url: string | null;
  image_urls: string[] | null;
  content: string | null;
  views: number;
  likes: number;
  created_at: string;
  status: string;
}

export default function ChannelProfilePage() {
  const { username } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [channel, setChannel] = useState<any>(null);
  const [posts, setPosts] = useState<ChannelPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(new Set());
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const viewedPosts = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!username) return;
    const fetch = async () => {
      setLoading(true);
      const { data: profile } = await supabase
        .from("profiles")
        .select("*")
        .eq("username", username)
        .eq("role", "channel" as any)
        .maybeSingle();

      if (!profile) { setLoading(false); return; }
      setChannel(profile);

      const [postsRes, subsRes] = await Promise.all([
        supabase
          .from("channel_posts")
          .select("*")
          .eq("channel_id", profile.id)
          .eq("status", "approved" as any)
          .order("created_at", { ascending: false }),
        supabase
          .from("channel_subscriptions")
          .select("id", { count: "exact", head: true })
          .eq("channel_id", profile.id),
      ]);

      setPosts(postsRes.data || []);
      setSubscriberCount(subsRes.count || 0);

      if (user) {
        const { data: sub } = await supabase
          .from("channel_subscriptions")
          .select("id")
          .eq("subscriber_id", user.id)
          .eq("channel_id", profile.id)
          .maybeSingle();
        setIsSubscribed(!!sub);

        const postIds = (postsRes.data || []).map(p => p.id);
        if (postIds.length > 0) {
          const { data: likes } = await supabase
            .from("channel_post_likes")
            .select("post_id")
            .eq("user_id", user.id)
            .in("post_id", postIds);
          if (likes) setLikedPosts(new Set(likes.map(l => l.post_id)));
        }
      }
      setLoading(false);
    };
    fetch();
  }, [username, user]);

  const toggleSubscribe = async () => {
    if (!user || !channel) { toast.error("Please sign in"); return; }
    try {
      if (isSubscribed) {
        await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", channel.id);
        setIsSubscribed(false);
        setSubscriberCount(prev => prev - 1);
      } else {
        await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: channel.id });
        setIsSubscribed(true);
        setSubscriberCount(prev => prev + 1);
      }
    } catch (e) { console.error(e); }
  };

  const toggleLike = async (postId: string) => {
    if (!user) { toast.error("Please sign in"); return; }
    const isLiked = likedPosts.has(postId);
    try {
      if (isLiked) {
        await supabase.from("channel_post_likes").delete().eq("user_id", user.id).eq("post_id", postId);
        setLikedPosts(prev => { const n = new Set(prev); n.delete(postId); return n; });
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: p.likes - 1 } : p));
      } else {
        await supabase.from("channel_post_likes").insert({ user_id: user.id, post_id: postId });
        setLikedPosts(prev => new Set(prev).add(postId));
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likes: p.likes + 1 } : p));
      }
    } catch (e) { console.error(e); }
  };

  const handlePostView = async (postId: string) => {
    if (!viewedPosts.current.has(postId)) {
      viewedPosts.current.add(postId);
      await supabase.rpc("increment_channel_post_views" as any, { post_id: postId });
    }
  };

  const shareChannel = () => {
    const url = `${window.location.origin}/channel/${username}`;
    if (navigator.share) {
      navigator.share({ title: channel?.full_name, url });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied!");
    }
  };

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  if (loading) {
    return (
      <AppLayout headerTitle="Channel">
        <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
      </AppLayout>
    );
  }

  if (!channel) {
    return (
      <AppLayout headerTitle="Channel">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground">Channel not found</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/channels")}>Browse Channels</Button>
        </div>
      </AppLayout>
    );
  }

  const totalViews = posts.reduce((sum, p) => sum + (p.views || 0), 0);
  const totalLikes = posts.reduce((sum, p) => sum + (p.likes || 0), 0);

  return (
    <AppLayout headerTitle={channel.full_name}>
      {/* Channel Header */}
      <div className="relative">
        <div className="h-36 md:h-48 bg-gradient-to-br from-primary/25 via-accent/15 to-primary/5" />
        <div className="max-w-4xl mx-auto px-4 -mt-12 md:-mt-16 pb-4">
          <div className="flex flex-col md:flex-row md:items-end gap-4">
            <Avatar className="w-24 h-24 md:w-28 md:h-28 border-4 border-background shadow-xl">
              <AvatarImage src={channel.avatar_url || ""} />
              <AvatarFallback className="bg-primary text-primary-foreground text-3xl font-bold">{channel.full_name[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h1 className="font-headline text-2xl md:text-3xl truncate">{channel.full_name}</h1>
              <p className="text-sm text-muted-foreground">@{channel.username}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button size="icon" variant="outline" className="rounded-full" onClick={shareChannel}>
                <Share2 className="w-4 h-4" />
              </Button>
              {user?.id !== channel.id && (
                <Button
                  variant={isSubscribed ? "outline" : "default"}
                  onClick={toggleSubscribe}
                  className="rounded-full px-6"
                >
                  {isSubscribed ? "Subscribed ✓" : "Subscribe"}
                </Button>
              )}
            </div>
          </div>

          {/* Stats row */}
          <div className="flex items-center gap-6 mt-4 text-sm">
            <div className="text-center">
              <span className="font-headline text-lg text-foreground">{formatCount(subscriberCount)}</span>
              <p className="text-[10px] text-muted-foreground">Subscribers</p>
            </div>
            <Separator orientation="vertical" className="h-8" />
            <div className="text-center">
              <span className="font-headline text-lg text-foreground">{posts.length}</span>
              <p className="text-[10px] text-muted-foreground">Posts</p>
            </div>
            <Separator orientation="vertical" className="h-8" />
            <div className="text-center">
              <span className="font-headline text-lg text-foreground">{formatCount(totalViews)}</span>
              <p className="text-[10px] text-muted-foreground">Views</p>
            </div>
            <Separator orientation="vertical" className="h-8" />
            <div className="text-center">
              <span className="font-headline text-lg text-foreground">{formatCount(totalLikes)}</span>
              <p className="text-[10px] text-muted-foreground">Likes</p>
            </div>
          </div>
        </div>
      </div>

      <Separator />

      {/* View mode toggle + Posts */}
      <div className="max-w-4xl mx-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-headline text-lg">Posts</h2>
          <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
            <Button
              variant="ghost" size="icon"
              className={cn("h-8 w-8 rounded-md", viewMode === "grid" && "bg-background shadow-sm")}
              onClick={() => setViewMode("grid")}
            >
              <Grid3X3 className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className={cn("h-8 w-8 rounded-md", viewMode === "list" && "bg-background shadow-sm")}
              onClick={() => setViewMode("list")}
            >
              <List className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Play className="w-12 h-12 text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">No posts yet</p>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.03 }}
                onViewportEnter={() => handlePostView(post.id)}
              >
                <Card className="overflow-hidden group cursor-pointer hover:shadow-lg transition-all border-border hover:border-primary/20"
                  onClick={() => navigate(`/channel-post/${post.id}`)}>
                  {post.post_type === "video" && post.video_url ? (
                    <div className="aspect-square bg-black relative overflow-hidden">
                      <video src={post.video_url} className="w-full h-full object-cover" preload="metadata" />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
                          <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
                        </div>
                      </div>
                      <div className="absolute bottom-1.5 left-1.5 flex items-center gap-2 text-[10px] text-white">
                        <span className="flex items-center gap-0.5 bg-black/60 rounded-full px-1.5 py-0.5"><Eye className="w-2.5 h-2.5" /> {formatCount(post.views)}</span>
                      </div>
                    </div>
                  ) : post.post_type === "image" && post.image_urls?.[0] ? (
                    <div className="aspect-square bg-muted overflow-hidden">
                      <img src={post.image_urls[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    </div>
                  ) : (
                    <div className="aspect-square bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center p-4">
                      <FileText className="w-8 h-8 text-muted-foreground" />
                    </div>
                  )}
                  <CardContent className="p-2.5">
                    <h3 className="text-xs font-medium line-clamp-2">{post.title}</h3>
                    <div className="flex items-center justify-between mt-1.5 text-[10px] text-muted-foreground">
                      <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); toggleLike(post.id); }}
                        className={cn("flex items-center gap-0.5 transition-colors", likedPosts.has(post.id) ? "text-red-500" : "")}
                      >
                        <Heart className={cn("w-3 h-3", likedPosts.has(post.id) && "fill-current")} /> {post.likes}
                      </button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {posts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
                onViewportEnter={() => handlePostView(post.id)}
              >
                <Card className="overflow-hidden hover:shadow-md transition-all border-border cursor-pointer" onClick={() => navigate(`/channel-post/${post.id}`)}>
                  <div className="flex">
                    {/* Thumbnail */}
                    <div className="w-32 md:w-48 shrink-0">
                      {post.post_type === "video" && post.video_url ? (
                        <div className="aspect-video bg-black relative h-full">
                          <video src={post.video_url} className="w-full h-full object-cover" preload="metadata" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <div className="w-8 h-8 rounded-full bg-primary/90 flex items-center justify-center">
                              <Play className="w-3 h-3 text-primary-foreground ml-0.5" fill="currentColor" />
                            </div>
                          </div>
                        </div>
                      ) : post.post_type === "image" && post.image_urls?.[0] ? (
                        <img src={post.image_urls[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center min-h-[80px]">
                          <FileText className="w-6 h-6 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    {/* Content */}
                    <CardContent className="p-3 flex-1 min-w-0">
                      <h3 className="font-medium text-sm line-clamp-2 mb-1">{post.title}</h3>
                      {post.description && <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{post.description}</p>}
                      {post.post_type === "text" && post.content && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{post.content}</p>
                      )}
                      <div className="flex items-center gap-4 text-[10px] text-muted-foreground">
                        <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                        <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {formatCount(post.views)}</span>
                        <button
                          onClick={() => toggleLike(post.id)}
                          className={cn("flex items-center gap-0.5 transition-colors", likedPosts.has(post.id) ? "text-red-500" : "")}
                        >
                          <Heart className={cn("w-3 h-3", likedPosts.has(post.id) && "fill-current")} /> {post.likes}
                        </button>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
