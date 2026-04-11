import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft, ThumbsUp, ThumbsDown, MessageCircle, Share2, Send, MapPin, Eye, Clock,
  Play, Bookmark, Flag, ChevronDown, ChevronUp, X, Pause
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { VideoPlayer, VideoPlayerHandle } from "@/components/video/VideoPlayer";
import { VideoThumbnail } from "@/components/video/VideoThumbnail";
import { cn } from "@/lib/utils";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import breakingFrame from "@/assets/news-frame-breaking.png";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";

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

  const [news, setNews] = useState<NewsItem | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [relatedNews, setRelatedNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savingBookmark, setSavingBookmark] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [sendingComment, setSendingComment] = useState(false);
  const [showFullDesc, setShowFullDesc] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(0);
  const [autoplayCountdown, setAutoplayCountdown] = useState<number | null>(null);

  // Mini-player state
  const [showMiniPlayer, setShowMiniPlayer] = useState(false);
  const [videoIsPlaying, setVideoIsPlaying] = useState(false);
  const playerRef = useRef<VideoPlayerHandle>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const viewedPostRef = useRef<string | null>(null);
  const autoplayTimer = useRef<ReturnType<typeof setInterval>>();

  // IntersectionObserver for mini-player
  useEffect(() => {
    const container = videoContainerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        // Show mini-player when video scrolls out of view AND is playing
        if (!entry.isIntersecting && videoIsPlaying) {
          setShowMiniPlayer(true);
        } else {
          setShowMiniPlayer(false);
        }
      },
      { threshold: 0.3 }
    );

    observer.observe(container);
    return () => observer.disconnect();
  }, [videoIsPlaying]);

  useEffect(() => {
    if (!id) return;
    fetchNewsDetail();
    fetchComments();
    if (user) {
      checkIfLiked();
      checkIfSaved();
      logWatchHistory();
    }
    return () => { if (autoplayTimer.current) clearInterval(autoplayTimer.current); };
  }, [id, user]);

  const logWatchHistory = async () => {
    if (!user || !id) return;
    try {
      await supabase.from("watch_history").insert({ user_id: user.id, content_id: id, content_type: "news" } as any);
    } catch {}
  };

  const checkIfSaved = async () => {
    if (!user || !id) return;
    const { data } = await supabase.from("saved_items").select("id").eq("user_id", user.id).eq("content_id", id).eq("content_type", "news").maybeSingle() as any;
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
    } catch { toast.error("Failed to save"); }
    finally { setSavingBookmark(false); }
  };

  useEffect(() => {
    if (!user || !news) return;
    const checkFollow = async () => {
      const [followRes, subCountRes] = await Promise.all([
        supabase.from("follows").select("id").eq("follower_id", user.id).eq("following_id", news.reporter.id).maybeSingle(),
        supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", news.reporter.id),
      ]);
      setIsFollowing(!!followRes.data);
      setSubscriberCount(subCountRes.count || 0);
    };
    checkFollow();
  }, [user, news]);

  useEffect(() => {
    if (user || !news) return;
    supabase.from("follows").select("id", { count: "exact", head: true }).eq("following_id", news.reporter.id)
      .then(({ count }) => setSubscriberCount(count || 0));
  }, [news, user]);

  const handleFollow = async () => {
    if (!user) { toast.error("Please sign in to subscribe"); return; }
    if (!news) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", news.reporter.id);
        setIsFollowing(false);
        setSubscriberCount(c => c - 1);
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: news.reporter.id });
        setIsFollowing(true);
        setSubscriberCount(c => c + 1);
        await supabase.from("notifications").insert({
          user_id: news.reporter.id, title: "New Subscriber",
          message: `${profile?.full_name || "Someone"} subscribed to your channel`, type: "follow",
        });
      }
    } catch (err: any) { toast.error(err.message || "Failed"); }
    finally { setFollowLoading(false); }
  };

  const fetchNewsDetail = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("news")
        .select(`id, video_url, thumbnail_url, caption, category, city, state, likes, views, created_at, is_featured, tags,
          reporter:profiles!news_reporter_id_fkey (id, full_name, username, avatar_url)`)
        .eq("id", id!)
        .single();
      if (error) throw error;
      const formatted = { ...data, reporter: Array.isArray(data.reporter) ? data.reporter[0] : data.reporter } as NewsItem;
      setNews(formatted);

      if (viewedPostRef.current !== id) {
        viewedPostRef.current = id!;
        await supabase.rpc("increment_views" as any, { news_id: id });
      }

      const { data: related } = await supabase
        .from("news")
        .select(`id, video_url, thumbnail_url, caption, category, city, state, likes, views, created_at, is_featured, tags,
          reporter:profiles!news_reporter_id_fkey (id, full_name, username, avatar_url)`)
        .eq("status", "approved")
        .eq("category", data.category as any)
        .neq("id", id!)
        .order("created_at", { ascending: false })
        .limit(8);
      if (related) {
        setRelatedNews(related.map(item => ({ ...item, reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter })) as NewsItem[]);
      }
    } catch { toast.error("Failed to load news"); }
    finally { setLoading(false); }
  };

  const fetchComments = async () => {
    if (!id) return;
    const { data } = await supabase
      .from("comments")
      .select(`id, content, created_at, user:profiles!comments_user_id_fkey (id, full_name, username, avatar_url)`)
      .eq("news_id", id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (data) setComments(data.map(c => ({ ...c, user: Array.isArray(c.user) ? c.user[0] : c.user })) as Comment[]);
  };

  const checkIfLiked = async () => {
    if (!user || !id) return;
    const { data } = await supabase.from("news_likes").select("id").eq("news_id", id).eq("user_id", user.id).maybeSingle();
    setIsLiked(!!data);
  };

  const handleLike = async () => {
    if (!user) { toast.error("Please sign in to like"); return; }
    if (!news) return;
    try {
      if (isLiked) {
        await supabase.from("news_likes").delete().eq("news_id", news.id).eq("user_id", user.id);
        setIsLiked(false);
        setNews(prev => prev ? { ...prev, likes: prev.likes - 1 } : prev);
      } else {
        await supabase.from("news_likes").insert({ news_id: news.id, user_id: user.id });
        setIsLiked(true);
        setNews(prev => prev ? { ...prev, likes: prev.likes + 1 } : prev);
      }
    } catch {}
  };

  const handleSendComment = async () => {
    if (!user || !id || !commentText.trim()) return;
    setSendingComment(true);
    try {
      const { error } = await supabase.from("comments").insert({ news_id: id, user_id: user.id, content: commentText.trim() });
      if (error) throw error;
      setCommentText("");
      fetchComments();
      toast.success("Comment posted!");
    } catch (error: any) { toast.error(error.message || "Failed to post comment"); }
    finally { setSendingComment(false); }
  };

  const handleVideoEnded = () => {
    if (relatedNews.length === 0) return;
    let count = 5;
    setAutoplayCountdown(count);
    autoplayTimer.current = setInterval(() => {
      count--;
      if (count <= 0) {
        clearInterval(autoplayTimer.current!);
        setAutoplayCountdown(null);
        navigate(`/news/${relatedNews[0].id}`);
      } else {
        setAutoplayCountdown(count);
      }
    }, 1000);
  };

  const cancelAutoplay = () => {
    if (autoplayTimer.current) clearInterval(autoplayTimer.current);
    setAutoplayCountdown(null);
  };

  const handleWhatsAppShare = () => {
    if (!news) return;
    const url = `${window.location.origin}/news/${news.id}`;
    const text = encodeURIComponent(`📰 ${news.caption}\n\n👉 ${url}\n\nvia MSS Newz`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const scrollToVideo = () => {
    videoContainerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setShowMiniPlayer(false);
  };

  const closeMiniPlayer = () => {
    playerRef.current?.pause();
    setShowMiniPlayer(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="shimmer aspect-video w-full" />
        <div className="p-4 space-y-3">
          <div className="shimmer h-6 w-full rounded" />
          <div className="shimmer h-4 w-3/4 rounded" />
          <div className="flex items-center gap-3">
            <div className="shimmer w-10 h-10 rounded-full" />
            <div className="shimmer h-4 w-32 rounded" />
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
  const titleLine = news.caption.split("\n\n")[0];
  const descLines = news.caption.split("\n\n").slice(1).join("\n\n");

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="max-w-5xl mx-auto lg:flex lg:gap-6 lg:px-4 lg:pt-4">
        {/* Main Column */}
        <div className="flex-1 min-w-0">
          {/* YouTube-style Video Player */}
          <div ref={videoContainerRef} className="relative">
            <VideoPlayer
              ref={playerRef}
              src={news.video_url}
              poster={news.thumbnail_url || undefined}
              overlayFrame={news.is_featured ? breakingFrame : undefined}
              onEnded={handleVideoEnded}
              onPlayingChange={setVideoIsPlaying}
              className="lg:rounded-xl overflow-hidden"
            />

            {/* Autoplay countdown overlay */}
            <AnimatePresence>
              {autoplayCountdown !== null && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-black/70 flex items-center justify-center z-40 lg:rounded-xl"
                >
                  <div className="text-center">
                    <p className="text-white text-sm mb-2">Up next in</p>
                    <div className="w-16 h-16 rounded-full border-4 border-primary flex items-center justify-center mb-3">
                      <span className="text-white text-2xl font-bold">{autoplayCountdown}</span>
                    </div>
                    <p className="text-white text-xs mb-3 max-w-[200px] line-clamp-2">{relatedNews[0]?.caption.split("\n\n")[0]}</p>
                    <Button size="sm" variant="outline" className="rounded-full text-white border-white/30" onClick={cancelAutoplay}>
                      Cancel
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {news.is_featured && (
              <div className="absolute top-3 left-3 z-30">
                <LiveBadge variant="breaking" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="px-4 lg:px-0 pt-3">
            <h1 className="text-base sm:text-lg font-semibold text-foreground leading-snug mb-1">{titleLine}</h1>

            {/* Collapsible description card */}
            <button
              onClick={() => setShowFullDesc(!showFullDesc)}
              className="w-full text-left rounded-xl bg-muted/50 hover:bg-muted/80 transition-colors p-3 mb-3"
            >
              <div className="flex items-center gap-x-1.5 text-xs text-muted-foreground flex-wrap">
                <span className="font-medium text-foreground">{formatCount(news.views)} views</span>
                <span>•</span>
                <span>{formatDistanceToNow(new Date(news.created_at), { addSuffix: true })}</span>
                {location && (<><span>•</span><span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{location}</span></>)}
                <CategoryBadge category={news.category} />
                {!showFullDesc && descLines && <span className="ml-1">...more</span>}
              </div>
              {showFullDesc && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="mt-2">
                  {descLines && <p className="text-sm text-foreground/80 whitespace-pre-wrap mb-2">{descLines}</p>}
                  {news.tags && news.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {news.tags.map(tag => (
                        <span key={tag} className="text-xs text-primary font-medium">#{tag}</span>
                      ))}
                    </div>
                  )}
                  <span className="text-xs text-muted-foreground mt-2 block">Show less</span>
                </motion.div>
              )}
            </button>

            {/* Channel row */}
            <div className="flex items-center gap-3 mb-3">
              <button onClick={() => navigate(`/profile/${news.reporter.username}`)} className="shrink-0">
                <Avatar className="w-10 h-10">
                  <AvatarImage src={news.reporter.avatar_url || undefined} />
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-semibold">
                    {news.reporter.full_name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </button>
              <div className="flex-1 min-w-0">
                <button onClick={() => navigate(`/profile/${news.reporter.username}`)} className="text-left">
                  <p className="text-sm font-medium text-foreground leading-none">{news.reporter.full_name}</p>
                </button>
                <p className="text-xs text-muted-foreground">{formatCount(subscriberCount)} subscribers</p>
              </div>
              {user?.id !== news.reporter.id && (
                <Button
                  size="sm"
                  className={cn("rounded-full px-5 h-9 text-sm font-medium", isFollowing ? "bg-muted text-foreground hover:bg-muted/80" : "bg-foreground text-background hover:bg-foreground/90")}
                  onClick={handleFollow}
                  disabled={followLoading}
                >
                  {isFollowing ? "Subscribed" : "Subscribe"}
                </Button>
              )}
            </div>

            {/* Action pills */}
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-3">
              <div className="flex items-center rounded-full bg-muted overflow-hidden shrink-0">
                <button onClick={handleLike} className={cn("flex items-center gap-1.5 px-4 py-2 text-sm font-medium transition-colors", isLiked ? "text-primary" : "text-foreground hover:bg-muted-foreground/10")}>
                  <ThumbsUp className={cn("w-5 h-5", isLiked && "fill-primary text-primary")} />
                  {formatCount(news.likes)}
                </button>
                <div className="w-px h-6 bg-border" />
                <button className="px-3 py-2 text-foreground hover:bg-muted-foreground/10 transition-colors">
                  <ThumbsDown className="w-5 h-5" />
                </button>
              </div>
              <button onClick={handleWhatsAppShare} className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted text-sm font-medium text-foreground hover:bg-muted-foreground/10 shrink-0 transition-colors">
                <Share2 className="w-5 h-5" /> Share
              </button>
              <button onClick={handleSave} disabled={savingBookmark} className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted text-sm font-medium text-foreground hover:bg-muted-foreground/10 shrink-0 transition-colors">
                <Bookmark className={cn("w-5 h-5", isSaved && "fill-primary text-primary")} /> {isSaved ? "Saved" : "Save"}
              </button>
              <button className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-muted text-sm font-medium text-foreground hover:bg-muted-foreground/10 shrink-0 transition-colors">
                <Flag className="w-5 h-5" /> Report
              </button>
            </div>
          </div>

            {/* Ad after actions */}
            {(!profile || profile.role === "free") && (
              <FeedAdBanner placement="detail" variant="banner" className="my-3" />
            )}

            <Separator />

          {/* Comments Section */}
          <div className="px-4 lg:px-0 py-4">
            <h2 className="font-semibold text-base mb-4 flex items-center gap-2">
              <MessageCircle className="w-5 h-5" />
              {comments.length} Comments
            </h2>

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
                    onChange={e => setCommentText(e.target.value)}
                    onKeyDown={e => e.key === "Enter" && handleSendComment()}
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
              <button onClick={() => navigate("/auth")} className="w-full py-3 rounded-xl bg-muted text-sm text-muted-foreground text-center mb-5 hover:bg-muted/80 transition-colors">
                Sign in to comment
              </button>
            )}

            <div className="space-y-4">
              {comments.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No comments yet. Be the first!</p>
              ) : (
                comments.map((comment, index) => (
                  <motion.div key={comment.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.03 }} className="flex gap-3">
                    <Avatar className="w-8 h-8 shrink-0 mt-0.5">
                      <AvatarImage src={comment.user.avatar_url || undefined} />
                      <AvatarFallback className="bg-muted text-muted-foreground text-xs">{comment.user.full_name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="text-xs font-semibold">@{comment.user.username}</span>
                        <span className="text-[10px] text-muted-foreground">{formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}</span>
                      </div>
                      <p className="text-sm text-foreground/90 leading-relaxed">{comment.content}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <button className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1"><ThumbsUp className="w-3 h-3" /></button>
                        <button className="text-[10px] text-muted-foreground hover:text-foreground flex items-center gap-1"><ThumbsDown className="w-3 h-3" /></button>
                        <button className="text-[10px] text-muted-foreground hover:text-foreground font-medium">Reply</button>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right sidebar — Up Next (desktop) */}
        <div className="hidden lg:block w-[400px] shrink-0 pt-0">
          {relatedNews.length > 0 && (
            <>
              <h2 className="text-sm font-bold mb-3">Up next</h2>
              {/* Sidebar ad */}
              {(!profile || profile.role === "free") && (
                <FeedAdBanner placement="sidebar" variant="compact" className="mb-3" />
              )}
              <div className="space-y-2">
                {relatedNews.map(item => (
                  <div key={item.id} className="flex gap-2 cursor-pointer group" onClick={() => navigate(`/news/${item.id}`)}>
                    <VideoThumbnail
                      thumbnailUrl={item.thumbnail_url}
                      videoUrl={item.video_url}
                      className="w-[168px] shrink-0 rounded-lg"
                    />
                    <div className="flex-1 min-w-0 py-0.5">
                      <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug mb-1">{item.caption.split("\n\n")[0]}</p>
                      <p className="text-xs text-muted-foreground">{item.reporter.full_name}</p>
                      <p className="text-xs text-muted-foreground">{formatCount(item.views)} views • {formatDistanceToNow(new Date(item.created_at), { addSuffix: false })}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Mobile Up Next */}
      <div className="lg:hidden">
        <Separator />
        {relatedNews.length > 0 && (
          <div className="px-4 py-4 pb-8">
            <h2 className="text-sm font-bold mb-3">Up next</h2>
            <div className="space-y-3">
              {relatedNews.map(item => (
                <div key={item.id} className="flex gap-3 cursor-pointer group" onClick={() => navigate(`/news/${item.id}`)}>
                  <VideoThumbnail
                    thumbnailUrl={item.thumbnail_url}
                    videoUrl={item.video_url}
                    className="w-[168px] shrink-0 rounded-xl"
                  />
                  <div className="flex-1 min-w-0 py-0.5">
                    <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug mb-1">{item.caption.split("\n\n")[0]}</p>
                    <p className="text-xs text-muted-foreground">{item.reporter.full_name}</p>
                    <p className="text-xs text-muted-foreground">{formatCount(item.views)} views • {formatDistanceToNow(new Date(item.created_at), { addSuffix: false })}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Mini-Player */}
      <AnimatePresence>
        {showMiniPlayer && news && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="fixed bottom-16 sm:bottom-4 right-2 sm:right-4 z-50 w-[calc(100%-1rem)] sm:w-[320px] bg-card border border-border rounded-xl shadow-2xl overflow-hidden cursor-pointer"
            onClick={scrollToVideo}
          >
            <div className="flex items-center gap-3 p-2">
              <div className="w-[120px] shrink-0 aspect-video rounded-lg overflow-hidden bg-black relative">
                <video
                  src={news.video_url}
                  className="w-full h-full object-cover"
                  muted
                  playsInline
                  poster={news.thumbnail_url || undefined}
                />
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Play className="w-6 h-6 text-white" fill="white" />
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{titleLine}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">{news.reporter.full_name}</p>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); closeMiniPlayer(); }}
                className="p-1.5 rounded-full hover:bg-muted transition-colors shrink-0"
              >
                <X className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
