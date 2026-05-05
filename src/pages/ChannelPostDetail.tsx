import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Heart, Eye, Share2, Loader2, ArrowLeft, Play, FileText, MessageSquare, Send, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";

export default function ChannelPostDetail() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [post, setPost] = useState<any>(null);
  const [channel, setChannel] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [relatedPosts, setRelatedPosts] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const viewedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!postId) return;
    const fetchPost = async () => {
      setLoading(true);

      const { data: postData } = await supabase
        .from("channel_posts")
        .select("*")
        .eq("id", postId)
        .maybeSingle();

      if (!postData) { setLoading(false); return; }
      setPost(postData);

      // Increment view once per session
      if (viewedRef.current !== postId) {
        viewedRef.current = postId;
        await supabase.rpc("increment_channel_post_views" as any, { post_id: postId });
        setPost((prev: any) => prev ? { ...prev, views: (prev.views || 0) + 1 } : prev);
      }

      // Fetch channel profile
      const { data: channelData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", postData.channel_id)
        .maybeSingle();
      setChannel(channelData);

      // Fetch subscriber count & check subscription
      const { count: subCount } = await supabase
        .from("channel_subscriptions")
        .select("id", { count: "exact", head: true })
        .eq("channel_id", postData.channel_id);
      setSubscriberCount(subCount || 0);

      if (user) {
        const [likeRes, subRes] = await Promise.all([
          supabase.from("channel_post_likes").select("id").eq("user_id", user.id).eq("post_id", postId).maybeSingle(),
          supabase.from("channel_subscriptions").select("id").eq("subscriber_id", user.id).eq("channel_id", postData.channel_id).maybeSingle(),
        ]);
        setIsLiked(!!likeRes.data);
        setIsSubscribed(!!subRes.data);
      }

      // Fetch related posts from same channel
      const { data: related } = await supabase
        .from("channel_posts")
        .select("*")
        .eq("channel_id", postData.channel_id)
        .eq("status", "approved" as any)
        .neq("id", postId)
        .order("created_at", { ascending: false })
        .limit(8);
      setRelatedPosts(related || []);

      // Log watch history
      if (user) {
        await supabase.from("watch_history").insert({
          user_id: user.id,
          content_id: postId,
          content_type: "channel_post",
        } as any).then(() => {});
        
        // Check if saved
        const { data: savedData } = await supabase
          .from("saved_items")
          .select("id")
          .eq("user_id", user.id)
          .eq("content_id", postId)
          .eq("content_type", "channel_post")
          .maybeSingle() as any;
        setIsSaved(!!savedData);
      }

      setLoading(false);
    };
    fetchPost();
  }, [postId, user]);

  // Load comments + realtime
  useEffect(() => {
    if (!postId) return;
    const load = async () => {
      const { data } = await supabase
        .from("post_comments" as any)
        .select("id, content, created_at, user_id, profiles:profiles!post_comments_user_id_fkey(full_name, username, avatar_url)")
        .eq("content_id", postId).eq("content_type", "channel_post")
        .order("created_at", { ascending: false }).limit(100);
      setComments(data || []);
    };
    load();

    const ch = supabase.channel(`comments-${postId}`)
      .on("postgres_changes",
        { event: "INSERT", schema: "public", table: "post_comments", filter: `content_id=eq.${postId}` },
        async (payload: any) => {
          const { data: prof } = await supabase.from("profiles").select("full_name, username, avatar_url").eq("id", payload.new.user_id).maybeSingle();
          setComments((prev) => [{ ...payload.new, profiles: prof }, ...prev.filter(c => c.id !== payload.new.id)]);
        })
      .on("postgres_changes",
        { event: "DELETE", schema: "public", table: "post_comments", filter: `content_id=eq.${postId}` },
        (payload: any) => setComments((prev) => prev.filter(c => c.id !== payload.old.id)))
      .on("postgres_changes",
        { event: "*", schema: "public", table: "channel_post_likes", filter: `post_id=eq.${postId}` },
        async () => {
          const { data } = await supabase.from("channel_posts").select("likes").eq("id", postId).maybeSingle();
          if (data) setPost((prev: any) => prev ? { ...prev, likes: data.likes } : prev);
        })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [postId]);

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) { toast.error("Please sign in to comment"); return; }
    const text = newComment.trim();
    if (!text || !postId) return;
    setPostingComment(true);
    const { error } = await supabase.from("post_comments" as any).insert({
      content_id: postId, content_type: "channel_post", user_id: user.id, content: text,
    });
    setPostingComment(false);
    if (error) { toast.error(error.message); return; }
    setNewComment("");
  };

  const deleteComment = async (id: string) => {
    await supabase.from("post_comments" as any).delete().eq("id", id);
  };

  const toggleLike = async () => {
    if (!user || !post) { toast.error("Please sign in"); return; }
    if (isLiked) {
      await supabase.from("channel_post_likes").delete().eq("user_id", user.id).eq("post_id", post.id);
      setIsLiked(false);
      setPost((prev: any) => ({ ...prev, likes: (prev.likes || 1) - 1 }));
    } else {
      await supabase.from("channel_post_likes").insert({ user_id: user.id, post_id: post.id });
      setIsLiked(true);
      setPost((prev: any) => ({ ...prev, likes: (prev.likes || 0) + 1 }));
    }
  };

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save"); return; }
    if (!postId) return;
    setSavingBookmark(true);
    try {
      if (isSaved) {
        await supabase.from("saved_items").delete().eq("user_id", user.id).eq("content_id", postId).eq("content_type", "channel_post") as any;
        setIsSaved(false);
        toast.success("Removed from saved");
      } else {
        await supabase.from("saved_items").insert({ user_id: user.id, content_id: postId, content_type: "channel_post" } as any);
        setIsSaved(true);
        toast.success("Saved to library");
      }
    } catch { toast.error("Failed"); }
    finally { setSavingBookmark(false); }
  };

  const toggleSubscribe = async () => {
    if (!user || !channel) { toast.error("Please sign in"); return; }
    if (isSubscribed) {
      await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", channel.id);
      setIsSubscribed(false);
      setSubscriberCount(prev => prev - 1);
    } else {
      await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: channel.id });
      setIsSubscribed(true);
      setSubscriberCount(prev => prev + 1);
    }
  };

  const sharePost = () => {
    const url = `${window.location.origin}/channel-post/${postId}`;
    if (navigator.share) {
      navigator.share({ title: post?.title, url });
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
      <AppLayout headerTitle="Post">
        <div className="max-w-6xl mx-auto p-4 space-y-4">
          <div className="shimmer w-full aspect-video rounded-xl" />
          <div className="shimmer h-6 w-3/4 rounded" />
          <div className="flex items-center gap-3">
            <div className="shimmer w-10 h-10 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <div className="shimmer h-4 w-32 rounded" />
              <div className="shimmer h-3 w-20 rounded" />
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!post) {
    return (
      <AppLayout headerTitle="Post">
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground">Post not found</p>
          <Button variant="outline" className="mt-4" onClick={() => navigate("/channels")}>Browse Channels</Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle={post.title}>
      <div className="max-w-6xl mx-auto pb-24">
        <div className="flex flex-col lg:flex-row gap-6 p-4">
          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Back button */}
            <Button variant="ghost" size="sm" className="mb-3 -ml-2" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-1" /> Back
            </Button>

            {/* Media */}
            {post.post_type === "video" && post.video_url ? (
              <div className="rounded-xl overflow-hidden bg-black aspect-video">
                <video
                  src={post.video_url}
                  controls
                  autoPlay
                  className="w-full h-full object-contain"
                />
              </div>
            ) : post.post_type === "image" && post.image_urls?.length > 0 ? (
              <div className="rounded-xl overflow-hidden">
                {post.image_urls.length === 1 ? (
                  <img src={post.image_urls[0]} alt={post.title} className="w-full rounded-xl max-h-[500px] object-contain bg-muted" />
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {post.image_urls.map((url: string, i: number) => (
                      <img key={i} src={url} alt="" className="w-full aspect-square object-cover rounded-lg" />
                    ))}
                  </div>
                )}
              </div>
            ) : post.post_type === "text" && post.content ? (
              <Card className="border-border">
                <CardContent className="p-6">
                  <div className="prose prose-sm max-w-none whitespace-pre-wrap text-foreground">{post.content}</div>
                </CardContent>
              </Card>
            ) : null}

            {/* Title & stats */}
            <div className="mt-4">
              <h1 className="font-headline text-xl md:text-2xl text-foreground">{post.title}</h1>
              <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Eye className="w-4 h-4" /> {formatCount(post.views || 0)} views</span>
                <span>•</span>
                <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex items-center gap-2 mt-4">
              <Button
                variant={isLiked ? "default" : "outline"}
                size="sm"
                className={cn("rounded-full gap-1.5", isLiked && "bg-red-500 hover:bg-red-600 text-white")}
                onClick={toggleLike}
              >
                <Heart className={cn("w-4 h-4", isLiked && "fill-current")} />
                {formatCount(post.likes || 0)}
              </Button>
              <Button variant="outline" size="sm" className="rounded-full gap-1.5" onClick={sharePost}>
                <Share2 className="w-4 h-4" /> Share
              </Button>
              <Button
                variant={isSaved ? "default" : "outline"}
                size="sm"
                className={cn("rounded-full gap-1.5", isSaved && "bg-primary text-primary-foreground")}
                onClick={handleSave}
                disabled={savingBookmark}
              >
                <Bookmark className={cn("w-4 h-4", isSaved && "fill-current")} />
                {isSaved ? "Saved" : "Save"}
              </Button>
            </div>

            <Separator className="my-4" />

            {/* Ad after actions */}
            <FeedAdBanner placement="detail" variant="banner" className="my-3" />

            {/* Channel info */}
            {channel && (
              <div className="flex items-center gap-3">
                <Avatar
                  className="w-10 h-10 cursor-pointer"
                  onClick={() => navigate(`/channel/${channel.username}`)}
                >
                  <AvatarImage src={channel.avatar_url || ""} />
                  <AvatarFallback className="bg-primary text-primary-foreground font-bold">{channel.full_name?.[0]}</AvatarFallback>
                </Avatar>
                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => navigate(`/channel/${channel.username}`)}
                >
                  <p className="font-medium text-sm text-foreground">{channel.full_name}</p>
                  <p className="text-xs text-muted-foreground">{formatCount(subscriberCount)} subscribers</p>
                </div>
                {user?.id !== channel.id && (
                  <Button
                    variant={isSubscribed ? "outline" : "default"}
                    size="sm"
                    className="rounded-full px-5"
                    onClick={toggleSubscribe}
                  >
                    {isSubscribed ? "Subscribed ✓" : "Subscribe"}
                  </Button>
                )}
              </div>
            )}

            {/* Description */}
            {post.description && (
              <Card className="mt-4 border-border">
                <CardContent className="p-4">
                  <p className="text-sm text-foreground whitespace-pre-wrap">{post.description}</p>
                  {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {post.tags.map((t: string, i: number) => (
                        <span key={i} className="text-xs bg-muted px-2 py-0.5 rounded-full text-primary">#{t}</span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Comments */}
            <Card className="mt-4 border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-3">
                  <MessageSquare className="w-4 h-4 text-primary" />
                  <h3 className="font-semibold text-sm">{comments.length} Comments</h3>
                </div>
                <form onSubmit={submitComment} className="flex gap-2 mb-4">
                  <Input value={newComment} onChange={(e) => setNewComment(e.target.value)}
                    placeholder={user ? "Add a comment…" : "Sign in to comment"} disabled={!user || postingComment} maxLength={2000} />
                  <Button type="submit" size="icon" disabled={!user || postingComment || !newComment.trim()}>
                    {postingComment ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  </Button>
                </form>
                <div className="space-y-3">
                  {comments.length === 0 && <p className="text-xs text-muted-foreground">Be the first to comment.</p>}
                  {comments.map((c) => (
                    <div key={c.id} className="flex gap-2 group">
                      <Avatar className="w-8 h-8 shrink-0">
                        <AvatarImage src={c.profiles?.avatar_url || ""} />
                        <AvatarFallback className="text-xs">{c.profiles?.full_name?.[0] || "?"}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-baseline gap-2">
                          <p className="text-xs font-semibold">{c.profiles?.full_name || "User"}</p>
                          <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(c.created_at), { addSuffix: true })}</p>
                        </div>
                        <p className="text-sm text-foreground whitespace-pre-wrap break-words">{c.content}</p>
                      </div>
                      {user?.id === c.user_id && (
                        <button onClick={() => deleteComment(c.id)} className="opacity-0 group-hover:opacity-100 text-[10px] text-muted-foreground hover:text-destructive">
                          Delete
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - related posts */}
          <div className="lg:w-80 xl:w-96 shrink-0">
            <h3 className="font-headline text-sm mb-3 text-foreground">More from this channel</h3>
            <FeedAdBanner placement="sidebar" variant="compact" className="mb-3" />
            {relatedPosts.length === 0 ? (
              <p className="text-xs text-muted-foreground">No other posts yet</p>
            ) : (
              <div className="space-y-3">
                {relatedPosts.map(rp => (
                  <div
                    key={rp.id}
                    className="flex gap-2 cursor-pointer group"
                    onClick={() => navigate(`/channel-post/${rp.id}`)}
                  >
                    {/* Thumbnail */}
                    <div className="w-40 shrink-0 rounded-lg overflow-hidden bg-muted aspect-video relative">
                      {rp.post_type === "video" && rp.video_url ? (
                        <>
                          <video src={rp.video_url} className="w-full h-full object-cover" preload="metadata" />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                            <div className="w-7 h-7 rounded-full bg-primary/90 flex items-center justify-center">
                              <Play className="w-3 h-3 text-primary-foreground ml-0.5" fill="currentColor" />
                            </div>
                          </div>
                        </>
                      ) : rp.post_type === "image" && rp.image_urls?.[0] ? (
                        <img src={rp.image_urls[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <FileText className="w-5 h-5 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium line-clamp-2 group-hover:text-primary transition-colors">{rp.title}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{formatCount(rp.views || 0)} views</p>
                      <p className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(rp.created_at), { addSuffix: true })}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
