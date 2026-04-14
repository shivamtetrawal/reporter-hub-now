import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Zap, Play, Eye, Heart, Film, ChevronRight, RefreshCw } from "lucide-react";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { AdCard } from "@/components/ads/AdCard";
import { useAds } from "@/hooks/useAds";
import { NewsCardSkeleton } from "@/components/ui/ShimmerSkeleton";
import { toast } from "sonner";

interface FeedItem {
  id: string;
  type: "news" | "channel" | "reel";
  title: string;
  thumbnailUrl: string | null;
  videoUrl: string | null;
  imageUrls?: string[] | null;
  views: number;
  likes: number;
  createdAt: string;
  category?: string;
  postType?: string;
  reporter: { id: string; name: string; username: string; avatarUrl: string | null };
}

export default function HomePage() {
  const navigate = useNavigate();
  const { profile, user } = useAuth();
  const showAds = !profile || profile.role === "free" || !profile.role;
  const [activeTab, setActiveTab] = useState("for_you");
  const [feedItems, setFeedItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [reelPreviews, setReelPreviews] = useState<any[]>([]);
  const [likedNews, setLikedNews] = useState<Set<string>>(new Set());
  const { getAdForIndex, shouldShowAds } = useAds("feed");
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastItemRef = useRef<HTMLDivElement | null>(null);

  const ITEMS_PER_PAGE = 15;

  useEffect(() => {
    if (!user) return;
    supabase.from("news_likes").select("news_id").eq("user_id", user.id).then(({ data }) => {
      if (data) setLikedNews(new Set(data.map(l => l.news_id)));
    });
  }, [user]);

  const fetchFeed = useCallback(async (pageNum: number, refresh = false) => {
    try {
      if (pageNum === 0) setLoading(true);
      const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;

      // Fetch news + channel posts in parallel
      let newsQuery = supabase.from("news")
        .select("id, video_url, thumbnail_url, caption, category, likes, views, created_at, reporter:profiles!news_reporter_id_fkey(id, full_name, username, avatar_url)")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .range(pageNum * ITEMS_PER_PAGE, (pageNum + 1) * ITEMS_PER_PAGE - 1);
      if (categoryFilter) newsQuery = newsQuery.eq("category", categoryFilter as any);

      let chQuery = supabase.from("channel_posts")
        .select("id, post_type, title, video_url, image_urls, thumbnail_url, views, likes, created_at, channel:profiles!channel_posts_channel_id_fkey(id, full_name, username, avatar_url)")
        .eq("status", "approved" as any)
        .order("created_at", { ascending: false })
        .range(pageNum * 5, (pageNum + 1) * 5 - 1);

      const [newsRes, chRes] = await Promise.all([newsQuery, chQuery]);

      const newsItems: FeedItem[] = ((newsRes.data || []) as any[]).map(item => ({
        id: item.id,
        type: "news" as const,
        title: item.caption,
        thumbnailUrl: item.thumbnail_url,
        videoUrl: item.video_url,
        views: item.views || 0,
        likes: item.likes || 0,
        createdAt: item.created_at,
        category: item.category,
        reporter: {
          id: (Array.isArray(item.reporter) ? item.reporter[0] : item.reporter)?.id || "",
          name: (Array.isArray(item.reporter) ? item.reporter[0] : item.reporter)?.full_name || "Unknown",
          username: (Array.isArray(item.reporter) ? item.reporter[0] : item.reporter)?.username || "",
          avatarUrl: (Array.isArray(item.reporter) ? item.reporter[0] : item.reporter)?.avatar_url || null,
        },
      }));

      const chItems: FeedItem[] = ((chRes.data || []) as any[]).map(item => ({
        id: item.id,
        type: "channel" as const,
        title: item.title,
        thumbnailUrl: item.thumbnail_url,
        videoUrl: item.video_url,
        imageUrls: item.image_urls,
        views: item.views || 0,
        likes: item.likes || 0,
        createdAt: item.created_at,
        postType: item.post_type,
        reporter: {
          id: (Array.isArray(item.channel) ? item.channel[0] : item.channel)?.id || "",
          name: (Array.isArray(item.channel) ? item.channel[0] : item.channel)?.full_name || "Unknown",
          username: (Array.isArray(item.channel) ? item.channel[0] : item.channel)?.username || "",
          avatarUrl: (Array.isArray(item.channel) ? item.channel[0] : item.channel)?.avatar_url || null,
        },
      }));

      // Merge and shuffle
      const combined = [...newsItems, ...chItems];
      for (let i = combined.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [combined[i], combined[j]] = [combined[j], combined[i]];
      }

      if (refresh || pageNum === 0) {
        setFeedItems(combined);
      } else {
        setFeedItems(prev => [...prev, ...combined]);
      }
      setHasMore(newsItems.length === ITEMS_PER_PAGE);
      setPage(pageNum);
    } catch (err) {
      console.error("Feed error:", err);
    } finally {
      setLoading(false);
    }
  }, [activeTab, ITEMS_PER_PAGE]);

  useEffect(() => { fetchFeed(0); }, [fetchFeed]);

  // Infinite scroll
  useEffect(() => {
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting && hasMore && !loading) fetchFeed(page + 1); },
      { threshold: 0.1 }
    );
    if (lastItemRef.current) observerRef.current.observe(lastItemRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, loading, page, fetchFeed]);

  // Fetch reels shelf
  useEffect(() => {
    supabase.from("reels")
      .select("id, title, thumbnail_url, video_url, views, likes, profiles(full_name, username, avatar_url)")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(10)
      .then(({ data }: any) => {
        if (data) {
          const shuffled = [...data];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          setReelPreviews(shuffled.slice(0, 8));
        }
      });
  }, []);

  const handleLike = async (newsId: string) => {
    if (!user) { toast.error("Please sign in to like"); return; }
    const isLiked = likedNews.has(newsId);
    if (isLiked) {
      await supabase.from("news_likes").delete().eq("news_id", newsId).eq("user_id", user.id);
      setLikedNews(prev => { const n = new Set(prev); n.delete(newsId); return n; });
    } else {
      await supabase.from("news_likes").insert({ news_id: newsId, user_id: user.id });
      setLikedNews(prev => new Set(prev).add(newsId));
    }
    setFeedItems(prev => prev.map(n => n.id === newsId ? { ...n, likes: n.likes + (isLiked ? -1 : 1) } : n));
  };

  const formatCount = (count: number) => count >= 1000 ? `${(count / 1000).toFixed(1)}K` : count.toString();

  const handleItemClick = (item: FeedItem) => {
    if (item.type === "news") navigate(`/news/${item.id}`);
    else if (item.type === "channel") navigate(`/channel-post/${item.id}`);
  };

  return (
    <AppLayout>
      {/* Breaking News Ticker */}
      <div className="bg-gradient-to-r from-primary via-primary to-primary/90 overflow-hidden relative">
        <div className="flex items-center py-2 px-4 gap-3">
          <LiveBadge variant="breaking" className="shrink-0 z-10" />
          <div className="overflow-hidden flex-1 relative">
            <div className="ticker-scroll flex gap-20 whitespace-nowrap">
              <span className="text-xs text-primary-foreground font-medium flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> BREAKING: Latest updates from across India
              </span>
              <span className="text-xs text-primary-foreground font-medium">📰 Stay informed with MSS Newz</span>
              <span className="text-xs text-primary-foreground font-medium">🔴 Real-time coverage</span>
            </div>
          </div>
        </div>
      </div>

      {/* YouTube-style Category Chips */}
      <div className="sticky top-[52px] z-30 glass-header">
        <CategoryTabs tabs={HOME_TABS} activeTab={activeTab} onTabChange={setActiveTab} />
      </div>

      {/* Reels Shelf */}
      {activeTab === "for_you" && reelPreviews.length > 0 && (
        <div className="px-4 pt-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Shorts</h3>
            </div>
            <button onClick={() => navigate("/reels")} className="text-xs text-primary font-medium hover:underline flex items-center gap-0.5">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-hide">
            {reelPreviews.map((reel: any, i: number) => (
              <motion.div key={reel.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
                className="min-w-[110px] max-w-[110px] shrink-0 cursor-pointer group" onClick={() => navigate("/reels")}>
                <div className="aspect-[9/16] bg-muted rounded-xl overflow-hidden relative">
                  {reel.thumbnail_url ? <img src={reel.thumbnail_url} alt="" className="w-full h-full object-cover" /> : <video src={reel.video_url} className="w-full h-full object-cover" preload="metadata" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 left-1.5 right-1.5">
                    <p className="text-[9px] text-white font-medium line-clamp-2 leading-tight">{reel.title || "Reel"}</p>
                    <p className="text-[8px] text-white/60 mt-0.5">{formatCount(reel.views)} views</p>
                  </div>
                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-primary/90 flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 text-white" fill="white" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {showAds && <FeedAdBanner placement="feed" variant="banner" className="mx-4 my-2" />}

      {/* YouTube-style Mixed Feed */}
      <div className="pb-20">
        {loading && feedItems.length === 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-4 py-4">
            {Array.from({ length: 6 }).map((_, i) => <NewsCardSkeleton key={i} />)}
          </div>
        ) : feedItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center px-4">
            <RefreshCw className="w-8 h-8 text-muted-foreground mb-3" />
            <p className="text-muted-foreground text-sm">No content yet</p>
            <button onClick={() => fetchFeed(0, true)} className="text-primary text-sm mt-3 hover:underline flex items-center gap-1">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-5 px-4 pt-4">
            {feedItems.map((item, index) => (
              <div key={`${item.type}-${item.id}`} ref={index === feedItems.length - 1 ? lastItemRef : null}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(index * 0.03, 0.3), duration: 0.25 }}
                  className="cursor-pointer group"
                  onClick={() => handleItemClick(item)}
                >
                  {/* Thumbnail */}
                  <div className="aspect-video bg-muted rounded-xl overflow-hidden relative">
                    {item.thumbnailUrl ? (
                      <img src={item.thumbnailUrl} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                    ) : item.videoUrl ? (
                      <video src={item.videoUrl} className="w-full h-full object-cover" preload="metadata" />
                    ) : item.imageUrls?.[0] ? (
                      <img src={item.imageUrls[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-secondary"><Play className="w-8 h-8 text-muted-foreground" /></div>
                    )}
                    {/* Play button overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                      <div className="w-12 h-12 rounded-full bg-black/70 flex items-center justify-center">
                        <Play className="w-5 h-5 text-white ml-0.5" fill="white" />
                      </div>
                    </div>
                    {/* Duration/views badge */}
                    <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">
                      {formatCount(item.views)} views
                    </div>
                    {item.type === "channel" && (
                      <div className="absolute top-1.5 left-1.5 bg-primary/90 text-primary-foreground text-[9px] px-1.5 py-0.5 rounded font-bold">Channel</div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex gap-2.5 mt-2.5">
                    <Avatar className="w-9 h-9 shrink-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate(`/profile/${item.reporter.username}`); }}>
                      <AvatarImage src={item.reporter.avatarUrl || ""} />
                      <AvatarFallback className="text-[10px] bg-primary text-primary-foreground font-bold">{item.reporter.name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium line-clamp-2 leading-snug text-foreground">{item.title}</p>
                      <div className="flex items-center gap-1 mt-1">
                        <p className="text-xs text-muted-foreground">{item.reporter.name}</p>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                        <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{formatCount(item.views)}</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5">
                          <button onClick={(e) => { e.stopPropagation(); if (item.type === "news") handleLike(item.id); }}
                            className={likedNews.has(item.id) ? "text-primary" : ""}>
                            <Heart className={`w-3 h-3 ${likedNews.has(item.id) ? "fill-primary" : ""}`} />
                          </button>
                          {formatCount(item.likes)}
                        </span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                  </div>
                </motion.div>

                {/* Inline ad every 4 items */}
                {showAds && shouldShowAds && (index + 1) % 4 === 0 && (() => {
                  const ad = getAdForIndex(Math.floor(index / 4));
                  return ad ? <div className="mt-4"><AdCard ad={ad} /></div> : null;
                })()}
              </div>
            ))}
          </div>
        )}

        {hasMore && !loading && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        )}
      </div>
    </AppLayout>
  );
}
