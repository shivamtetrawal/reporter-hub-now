import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Users, Play, Image, FileText, Heart, Eye, Share2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";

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

  const shareChannel = () => {
    const url = `${window.location.origin}/channel/${username}`;
    if (navigator.share) {
      navigator.share({ title: channel?.full_name, url });
    } else {
      navigator.clipboard.writeText(url);
      toast.success("Link copied!");
    }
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

  return (
    <AppLayout headerTitle={channel.full_name}>
      {/* Channel Header */}
      <div className="relative">
        <div className="h-32 bg-gradient-to-br from-primary/20 via-accent/10 to-primary/5" />
        <div className="px-4 -mt-10 pb-4">
          <div className="flex items-end gap-4">
            <Avatar className="w-20 h-20 border-4 border-background shadow-lg">
              <AvatarImage src={channel.avatar_url || ""} />
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl font-bold">{channel.full_name[0]}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0 pb-1">
              <h1 className="font-headline text-xl truncate">{channel.full_name}</h1>
              <p className="text-sm text-muted-foreground">@{channel.username}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-4">
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              <span className="font-medium text-foreground">{subscriberCount}</span> subscribers
            </div>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">{posts.length}</span> posts
            </div>
            <div className="flex-1" />
            <Button size="icon" variant="outline" onClick={shareChannel}><Share2 className="w-4 h-4" /></Button>
            {user?.id !== channel.id && (
              <Button
                variant={isSubscribed ? "outline" : "default"}
                onClick={toggleSubscribe}
              >
                {isSubscribed ? "Subscribed ✓" : "Subscribe"}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Posts */}
      <div className="p-4 space-y-4">
        {posts.length === 0 ? (
          <p className="text-center text-muted-foreground py-8 text-sm">No posts yet</p>
        ) : (
          posts.map(post => (
            <motion.div key={post.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <Card className="overflow-hidden">
                {post.post_type === "video" && post.video_url && (
                  <div className="aspect-video bg-black">
                    <video src={post.video_url} className="w-full h-full object-cover" controls preload="metadata" />
                  </div>
                )}
                {post.post_type === "image" && post.image_urls && post.image_urls.length > 0 && (
                  <div className={`grid gap-1 ${post.image_urls.length === 1 ? "" : "grid-cols-2"}`}>
                    {post.image_urls.slice(0, 4).map((url, i) => (
                      <div key={i} className="aspect-square bg-muted">
                        <img src={url} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                )}

                <CardContent className="p-4">
                  <h3 className="font-medium mb-1">{post.title}</h3>
                  {post.description && <p className="text-sm text-muted-foreground mb-2">{post.description}</p>}
                  {post.post_type === "text" && post.content && (
                    <p className="text-sm text-foreground/80 mb-2 whitespace-pre-wrap">{post.content}</p>
                  )}
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                    <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {post.views}</span>
                    <button
                      onClick={() => toggleLike(post.id)}
                      className={`flex items-center gap-1 transition-colors ${likedPosts.has(post.id) ? "text-red-500" : ""}`}
                    >
                      <Heart className={`w-3 h-3 ${likedPosts.has(post.id) ? "fill-current" : ""}`} /> {post.likes}
                    </button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </AppLayout>
  );
}