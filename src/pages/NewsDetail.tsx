import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, Heart, MessageCircle, Share2, Send, MapPin, Eye, Clock,
  Play, Pause, Volume2, VolumeX, Maximize, MoreHorizontal, Bookmark, Flag
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";

import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { NewsCard } from "@/components/news/NewsCard";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import breakingFrame from "@/assets/news-frame-breaking.png";
import liveFrame from "@/assets/news-frame-live.png";

interface NewsItem {
  id: string;
  video_url: string;
  thumbnail_url: string | null;
  caption: string;
  category: string;
  city: string | null;
  state: string | null;
  likes: number;
  views: number;
  created_at: string;
  is_featured: boolean | null;
  tags: string[] | null;
  reporter: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
}

interface Comment {
  id: string;
  content: string;
  created_at: string;
  user: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
}

export default function NewsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const videoRef = useRef<HTMLVideoElement>(null);

  const [news, setNews] = useState<NewsItem | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [relatedNews, setRelatedNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showFullCaption, setShowFullCaption] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  const viewedPostRef = useRef<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchNewsDetail();
    fetchComments();
    if (user) {
      checkIfLiked();
      checkIfSaved();
      logWatchHistory();
    }
  }, [id, user]);

  const logWatchHistory = async () => {
    if (!user || !id) return;
    try {
      // Upsert watch history - just insert, duplicates are fine for history
      await supabase.from("watch_history").insert({
        user_id: user.id,
        content_id: id,
        content_type: "news",
      } as any);
    } catch (e) {
      // Silently fail - non-critical
    }
  };

  const checkIfSaved = async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from("saved_items")
      .select("id")
      .eq("user_id", user.id)
      .eq("content_id", id)
      .eq("content_type", "news")
      .maybeSingle() as any;
    setIsSaved(!!data);
  };

  const handleSave = async () => {
    if (!user) { toast.error("Please sign in to save"); return; }
    if (!id) return;
    setSavingBookmark(true);
    try {
      if (isSaved) {
        await supabase.from("saved_items").delete().eq("user_id", user.id).eq("content_id", id).eq("content_type", "news") as any;
        setIsSaved(false);
        toast.success("Removed from saved");
      } else {
        await supabase.from("saved_items").insert({ user_id: user.id, content_id: id, content_type: "news" } as any);
        setIsSaved(true);
        toast.success("Saved to library");
      }
    } catch (e: any) {
      toast.error("Failed to save");
    } finally {
      setSavingBookmark(false);
    }
  };

  useEffect(() => {
    if (!user || !news) return;
    const checkFollow = async () => {
      const { data } = await supabase
        .from("follows")
        .select("id")
        .eq("follower_id", user.id)
        .eq("following_id", news.reporter.id)
        .maybeSingle();
      setIsFollowing(!!data);
    };
    checkFollow();
  }, [user, news]);

  const handleFollow = async () => {
    if (!user) { toast.error("Please sign in to follow"); return; }
    if (!news) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", news.reporter.id);
        setIsFollowing(false);
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: news.reporter.id });
        setIsFollowing(true);
        await supabase.from("notifications").insert({
          user_id: news.reporter.id,
          title: "New Follower",
          message: `${profile?.full_name || "Someone"} started following you`,
          type: "follow",
        });
      }
    } catch (err: any) {
      toast.error(err.message || "Failed");
    } finally {
      setFollowLoading(false);
    }
  };

  const fetchNewsDetail = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("news")
        .select(`
          id, video_url, thumbnail_url, caption, category, city, state,
          likes, views, created_at, is_featured, tags,
          reporter:profiles!news_reporter_id_fkey (
            id, full_name, username, avatar_url
          )
        `)
        .eq("id", id!)
        .single();

      if (error) throw error;

      const formatted = {
        ...data,
        reporter: Array.isArray(data.reporter) ? data.reporter[0] : data.reporter,
      } as NewsItem;

      setNews(formatted);

      // Increment views only once per post per page load
      if (viewedPostRef.current !== id) {
        viewedPostRef.current = id!;
        await supabase.rpc("increment_views" as any, { news_id: id });
      }

      // Fetch related news
      const { data: related } = await supabase
        .from("news")
        .select(`
          id, video_url, thumbnail_url, caption, category, city, state,
          likes, views, created_at, is_featured, tags,
          reporter:profiles!news_reporter_id_fkey (
            id, full_name, username, avatar_url
          )
        `)
        .eq("status", "approved")
        .eq("category", data.category as any)
        .neq("id", id!)
        .order("created_at", { ascending: false })
        .limit(6);

      if (related) {
        setRelatedNews(
          related.map((item) => ({
            ...item,
            reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
          })) as NewsItem[]
        );
      }
    } catch (error) {
      console.error("Error fetching news:", error);
      toast.error("Failed to load news");
    } finally {
      setLoading(false);
    }
  };

  const fetchComments = async () => {
    if (!id) return;
    const { data } = await supabase
      .from("comments")
      .select(`
        id, content, created_at,
        user:profiles!comments_user_id_fkey (
          id, full_name, username, avatar_url
        )
      `)
      .eq("news_id", id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (data) {
      setComments(
        data.map((c) => ({
          ...c,
          user: Array.isArray(c.user) ? c.user[0] : c.user,
        })) as Comment[]
      );
    }
  };

  const checkIfLiked = async () => {
    if (!user || !id) return;
    const { data } = await supabase
      .from("news_likes")
      .select("id")
      .eq("news_id", id)
      .eq("user_id", user.id)
      .maybeSingle();
    setIsLiked(!!data);
  };

  const handleLike = async () => {
    if (!user) { toast.error("Please sign in to like"); return; }
    if (!news) return;

    try {
      if (isLiked) {
        await supabase.from("news_likes").delete().eq("news_id", news.id).eq("user_id", user.id);
        setIsLiked(false);
        setNews((prev) => prev ? { ...prev, likes: prev.likes - 1 } : prev);
      } else {
        await supabase.from("news_likes").insert({ news_id: news.id, user_id: user.id });
        setIsLiked(true);
        setNews((prev) => prev ? { ...prev, likes: prev.likes + 1 } : prev);
      }
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const handleSendComment = async () => {
    if (!user || !id || !commentText.trim()) return;
    setSendingComment(true);
    try {
      const { error } = await supabase.from("comments").insert({
        news_id: id,
        user_id: user.id,
        content: commentText.trim(),
      });
      if (error) throw error;
      setCommentText("");
      fetchComments();
      toast.success("Comment posted!");
    } catch (error: any) {
      toast.error(error.message || "Failed to post comment");
    } finally {
      setSendingComment(false);
    }
  };

  const handlePlayPause = () => {
    const v = videoRef.current;
    if (!v) return;
    if (isPlaying) v.pause();
    else v.play();
    setIsPlaying(!isPlaying);
  };

  const handleWhatsAppShare = () => {
    if (!news) return;
    const url = `${window.location.origin}/news/${news.id}`;
    const text = encodeURIComponent(`📰 ${news.caption}\n\n👉 ${url}\n\nvia MSS Newz`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handleFullscreen = () => {
    videoRef.current?.requestFullscreen?.();
  };

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="sticky top-0 z-40 bg-card/80 backdrop-blur-xl border-b border-border px-4 py-3">
          <div className="shimmer h-6 w-24 rounded" />
        </div>
        <div className="shimmer aspect-video w-full" />
        <div className="p-4 space-y-3">
          <div className="shimmer h-6 w-full rounded" />
          <div className="shimmer h-4 w-3/4 rounded" />
          <div className="flex items-center gap-3">
            <div className="shimmer w-10 h-10 rounded-full" />
            <div className="space-y-1.5 flex-1">
              <div className="shimmer h-4 w-32 rounded" />
              <div className="shimmer h-3 w-20 rounded" />
            </div>
          </div>
          <div className="flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="shimmer h-9 w-20 rounded-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!news) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">News not found</p>
          <Button onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </div>
    );
  }

  const location = [news.city, news.state].filter(Boolean).join(", ");
  const overlayFrame = news.is_featured ? breakingFrame : null;

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Top Bar */}
      <div className="sticky top-0 z-50 glass-header">
        <div className="flex items-center justify-between px-3 py-2.5 max-w-4xl mx-auto">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-foreground hover:text-primary transition-colors">
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm font-medium">Back</span>
          </button>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleSave} disabled={savingBookmark}>
              <Bookmark className={cn("w-5 h-5", isSaved && "fill-primary text-primary")} />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <Flag className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto">
        {/* Full-screen Video Player */}
        <div className="relative bg-black aspect-video cursor-pointer group" onClick={handlePlayPause}>
          <video
            ref={videoRef}
            src={news.video_url}
            poster={news.thumbnail_url || undefined}
            className="w-full h-full object-contain"
            muted={isMuted}
            playsInline
            loop
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />

          {/* Overlay Frame */}
          {overlayFrame && (
            <img src={overlayFrame} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10" />
          )}

          {/* Play/Pause Overlay */}
          <AnimatePresence>
            {!isPlaying && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute inset-0 flex items-center justify-center z-20"
              >
                <div className="w-16 h-16 rounded-full bg-primary/90 flex items-center justify-center shadow-glow backdrop-blur-sm">
                  <Play className="w-8 h-8 text-primary-foreground ml-1" fill="currentColor" />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Controls Overlay */}
          <div className="absolute bottom-0 inset-x-0 glass-nav p-4 z-20 opacity-0 group-hover:opacity-100 transition-all duration-300 border-t-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <button onClick={(e) => { e.stopPropagation(); setIsMuted(!isMuted); }}>
                  {isMuted ? <VolumeX className="w-5 h-5 text-white" /> : <Volume2 className="w-5 h-5 text-white" />}
                </button>
                <div className="flex items-center gap-1.5 text-white/80">
                  <Eye className="w-3.5 h-3.5" />
                  <span className="text-xs font-medium">{formatCount(news.views)}</span>
                </div>
              </div>
              <button onClick={(e) => { e.stopPropagation(); handleFullscreen(); }}>
                <Maximize className="w-5 h-5 text-white" />
              </button>
            </div>
          </div>

          {/* Badges */}
          {news.is_featured && (
            <div className="absolute top-3 left-3 z-30">
              <LiveBadge variant="breaking" />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="px-4 pt-4">
          {/* Category & Time */}
          <div className="flex items-center gap-2 mb-3">
            <CategoryBadge category={news.category} />
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="w-3 h-3" />
              <span>{formatDistanceToNow(new Date(news.created_at), { addSuffix: true })}</span>
            </div>
            {location && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <MapPin className="w-3 h-3" />
                <span>{location}</span>
              </div>
            )}
          </div>

          {/* Title / Caption */}
          <h1 className="font-headline text-2xl md:text-3xl text-foreground leading-tight mb-2">
            {news.caption.split("\n\n")[0]}
          </h1>

          {/* Description (from caption after double newline) */}
          {news.caption.includes("\n\n") && (
            <div className="mb-4">
              <p
                className={cn(
                  "text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap",
                  !showFullCaption && "line-clamp-4"
                )}
              >
                {news.caption.split("\n\n").slice(1).join("\n\n")}
              </p>
              {news.caption.split("\n\n").slice(1).join("\n\n").length > 200 && (
                <button
                  onClick={() => setShowFullCaption(!showFullCaption)}
                  className="text-xs text-primary font-medium mt-1 hover:underline"
                >
                  {showFullCaption ? "Show less" : "Show more"}
                </button>
              )}
            </div>
          )}

          {/* Tags */}
          {news.tags && news.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-4">
              {news.tags.map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-full bg-muted text-xs text-muted-foreground font-medium">
                  #{tag}
                </span>
              ))}
            </div>
          )}

          {/* Reporter Info */}
          <div className="flex items-center justify-between py-3 border-y border-border mb-4">
            <button
              onClick={() => navigate(`/profile/${news.reporter.username}`)}
              className="flex items-center gap-3"
            >
              <Avatar className="w-11 h-11 border-2 border-primary/20">
                <AvatarImage src={news.reporter.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                  {news.reporter.full_name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="font-semibold text-sm text-foreground">{news.reporter.full_name}</p>
                <p className="text-xs text-muted-foreground">@{news.reporter.username}</p>
              </div>
            </button>
            {user?.id !== news.reporter.id && (
              <Button
                size="sm"
                className={cn("rounded-full px-5", isFollowing ? "bg-muted text-foreground hover:bg-muted/80" : "bg-primary text-primary-foreground hover:bg-primary/90")}
                onClick={handleFollow}
                disabled={followLoading}
              >
                {isFollowing ? "Following" : "Follow"}
              </Button>
            )}
          </div>

          {/* Action Bar */}
          <div className="flex items-center justify-between py-3 mb-4">
            <div className="flex items-center gap-5">
              <button onClick={handleLike} className="flex items-center gap-1.5 group">
                <Heart className={cn("w-6 h-6 transition-all", isLiked ? "text-primary fill-primary scale-110" : "text-muted-foreground group-hover:text-primary")} />
                <span className={cn("text-sm font-semibold", isLiked ? "text-primary" : "text-muted-foreground")}>{formatCount(news.likes)}</span>
              </button>
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MessageCircle className="w-6 h-6" />
                <span className="text-sm font-semibold">{comments.length}</span>
              </div>
              <button onClick={handleWhatsAppShare} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
                <Share2 className="w-6 h-6" />
              </button>
            </div>

            <button onClick={handleWhatsAppShare} className="whatsapp-btn text-xs">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
              </svg>
              शेयर करें
            </button>
          </div>
        </div>

        <Separator />

        {/* Comments Section */}
        <div className="px-4 py-4">
          <h2 className="font-headline text-xl mb-4 flex items-center gap-2">
            <MessageCircle className="w-5 h-5 text-primary" />
            Comments ({comments.length})
          </h2>

          {/* Comment Input */}
          {user ? (
            <div className="flex items-center gap-3 mb-5">
              <Avatar className="w-9 h-9 shrink-0">
                <AvatarImage src={profile?.avatar_url || undefined} />
                <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                  {profile?.full_name?.charAt(0) || "U"}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 relative">
                <Input
                  placeholder="Add a comment..."
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendComment()}
                  className="pr-10 bg-muted border-0 rounded-full h-10"
                />
                <button
                  onClick={handleSendComment}
                  disabled={!commentText.trim() || sendingComment}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-primary hover:bg-primary/10 disabled:opacity-40 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => navigate("/auth")}
              className="w-full py-3 rounded-xl bg-muted text-sm text-muted-foreground text-center mb-5 hover:bg-muted/80 transition-colors"
            >
              Sign in to comment
            </button>
          )}

          {/* Comments List */}
          <div className="space-y-4">
            {comments.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No comments yet. Be the first to comment!
              </p>
            ) : (
              comments.map((comment, index) => (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex gap-3"
                >
                  <Avatar className="w-8 h-8 shrink-0 mt-0.5">
                    <AvatarImage src={comment.user.avatar_url || undefined} />
                    <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                      {comment.user.full_name.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="bg-muted/60 rounded-2xl rounded-tl-md px-3.5 py-2.5">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-semibold text-foreground">
                          {comment.user.full_name}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          @{comment.user.username}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 leading-relaxed">
                        {comment.content}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 mt-1 px-2">
                      <span className="text-[10px] text-muted-foreground">
                        {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
                      </span>
                      <button className="text-[10px] text-muted-foreground hover:text-primary font-medium">Reply</button>
                      <button className="text-[10px] text-muted-foreground hover:text-primary font-medium">Like</button>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        <Separator />

        {/* Related News */}
        {relatedNews.length > 0 && (
          <div className="px-4 py-4 pb-8">
            <h2 className="font-headline text-xl mb-4">Related News</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {relatedNews.map((item) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="cursor-pointer"
                  onClick={() => navigate(`/news/${item.id}`)}
                >
                  <div className="flex gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors">
                    <div className="relative w-[100px] h-[70px] rounded-lg overflow-hidden shrink-0 bg-muted">
                      <video
                        src={item.video_url}
                        poster={item.thumbnail_url || undefined}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                        preload="metadata"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Play className="w-5 h-5 text-white" fill="white" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 py-0.5">
                      <p className="text-xs font-semibold text-foreground line-clamp-2 leading-relaxed mb-1.5">
                        {item.caption}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <span>{item.reporter.full_name}</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(item.created_at), { addSuffix: false })}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
