import { useState, useEffect, useRef, useCallback } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { NewsCard } from "./NewsCard";
import { toast } from "sonner";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion } from "framer-motion";
import { NewsCardSkeleton } from "@/components/ui/ShimmerSkeleton";
import { AdCard } from "@/components/ads/AdCard";
import { useAds } from "@/hooks/useAds";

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
  reporter: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
}

interface NewsFeedProps {
  category?: string;
  state?: string;
  district?: string;
  city?: string;
  reporterId?: string;
  showAds?: boolean;
  variant?: "feed" | "grid" | "compact";
  limit?: number;
  layout?: "vertical" | "horizontal";
  districtOnly?: boolean;
  sortBy?: "newest" | "most_liked";
}

export function NewsFeed({ category, state, district, city, reporterId, showAds = false, variant = "feed", limit, layout = "vertical", districtOnly = false, sortBy = "newest" }: NewsFeedProps) {
  const { user, profile } = useAuth();
  const { getAdForIndex, shouldShowAds } = useAds("feed");
  const isMobile = useIsMobile();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [likedNews, setLikedNews] = useState<Set<string>>(new Set());
  
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastItemRef = useRef<HTMLDivElement | null>(null);

  const ITEMS_PER_PAGE = limit || 10;
  const effectiveVariant = variant === "feed" && !isMobile ? "compact" : variant;

  useEffect(() => {
    if (!user) return;
    const fetchLikes = async () => {
      const { data } = await supabase.from("news_likes").select("news_id").eq("user_id", user.id);
      if (data) setLikedNews(new Set(data.map(l => l.news_id)));
    };
    fetchLikes();
  }, [user]);

  const fetchNews = useCallback(async (pageNum: number, refresh = false) => {
    try {
      if (pageNum === 0) setLoading(true);
      let query = supabase
        .from("news")
        .select(`id, video_url, thumbnail_url, caption, category, city, state, likes, views, created_at, is_featured, reporter:profiles!news_reporter_id_fkey (id, full_name, username, avatar_url)`)
        .eq("status", "approved")
        .order(sortBy === "most_liked" ? "likes" : "created_at", { ascending: false })
        .range(pageNum * ITEMS_PER_PAGE, (pageNum + 1) * ITEMS_PER_PAGE - 1);

      if (category) query = query.eq("category", category as any);
      if (state) query = query.eq("state", state);
      if (city) query = query.ilike("city", `%${city}%`);
      if (reporterId) query = query.eq("reporter_id", reporterId);
      if (districtOnly && district) query = query.eq("city", district);

      const { data, error } = await query;
      if (error) throw error;

      const shuffled = (data || []).map(item => ({
        ...item,
        reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
      })) as NewsItem[];
      if (sortBy === "newest" && !category && !reporterId) {
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
      }

      if (refresh || pageNum === 0) {
        setNews(shuffled);
      } else {
        setNews(prev => [...prev, ...shuffled]);
      }
      setHasMore(!limit && shuffled.length === ITEMS_PER_PAGE);
      setPage(pageNum);
    } catch (error) {
      console.error("Error fetching news:", error);
    } finally {
      setLoading(false);
    }
  }, [category, state, district, city, reporterId, ITEMS_PER_PAGE, limit, districtOnly, sortBy]);

  useEffect(() => { fetchNews(0); }, [fetchNews]);

  useEffect(() => {
    if (limit) return;
    if (observerRef.current) observerRef.current.disconnect();
    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) fetchNews(page + 1);
      },
      { threshold: 0.1 }
    );
    if (lastItemRef.current) observerRef.current.observe(lastItemRef.current);
    return () => observerRef.current?.disconnect();
  }, [hasMore, loading, page, fetchNews, limit]);

  useEffect(() => {
    const channel = supabase
      .channel("news-feed")
      .on("postgres_changes", { event: "*", schema: "public", table: "news" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new.status === "approved") fetchNews(0, true);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchNews]);

  const handleLike = async (newsId: string) => {
    if (!user) { toast.error("Please sign in to like news"); return; }
    const isLiked = likedNews.has(newsId);
    try {
      if (isLiked) {
        await supabase.from("news_likes").delete().eq("news_id", newsId).eq("user_id", user.id);
        setLikedNews(prev => { const next = new Set(prev); next.delete(newsId); return next; });
      } else {
        await supabase.from("news_likes").insert({ news_id: newsId, user_id: user.id });
        setLikedNews(prev => new Set(prev).add(newsId));
      }
      setNews(prev => prev.map(n => n.id === newsId ? { ...n, likes: n.likes + (isLiked ? -1 : 1) } : n));
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  if (loading && news.length === 0) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 px-4 py-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <NewsCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (news.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-muted/50 flex items-center justify-center mb-3">
          <RefreshCw className="w-6 h-6 text-muted-foreground" />
        </div>
        <p className="text-muted-foreground text-sm font-medium">No news available yet</p>
        <button onClick={() => fetchNews(0, true)} className="flex items-center gap-1.5 text-primary text-sm mt-3 font-medium hover:underline">
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>
    );
  }

  if (layout === "horizontal") {
    return (
      <>
        {news.map((item, index) => (
          <NewsCard
            key={item.id}
            id={item.id}
            videoUrl={item.video_url}
            thumbnailUrl={item.thumbnail_url || undefined}
            caption={item.caption}
            category={item.category}
            city={item.city || undefined}
            state={item.state || undefined}
            likes={item.likes}
            views={item.views}
            createdAt={item.created_at}
            reporter={{ id: item.reporter.id, name: item.reporter.full_name, username: item.reporter.username, avatarUrl: item.reporter.avatar_url || undefined }}
            isLiked={likedNews.has(item.id)}
            isFeatured={item.is_featured || false}
            onLike={() => handleLike(item.id)}
            variant="compact"
            index={index}
          />
        ))}
      </>
    );
  }

  if (effectiveVariant === "compact") {
    return (
      <div className="px-4 py-3">
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {news.map((item, index) => (
            <div key={item.id} ref={index === news.length - 1 ? lastItemRef : null}>
              <NewsCard
                id={item.id}
                videoUrl={item.video_url}
                thumbnailUrl={item.thumbnail_url || undefined}
                caption={item.caption}
                category={item.category}
                city={item.city || undefined}
                state={item.state || undefined}
                likes={item.likes}
                views={item.views}
                createdAt={item.created_at}
                reporter={{ id: item.reporter.id, name: item.reporter.full_name, username: item.reporter.username, avatarUrl: item.reporter.avatar_url || undefined }}
                isLiked={likedNews.has(item.id)}
                isFeatured={item.is_featured || false}
                onLike={() => handleLike(item.id)}
                variant="compact"
                index={index}
              />
            </div>
          ))}
        </div>
        {hasMore && !limit && (
          <div className="flex justify-center py-8">
            <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={variant === "grid" ? "space-y-3" : ""}>
      {news.map((item, index) => (
        <div key={item.id} ref={index === news.length - 1 ? lastItemRef : null}>
          <NewsCard
            id={item.id}
            videoUrl={item.video_url}
            thumbnailUrl={item.thumbnail_url || undefined}
            caption={item.caption}
            category={item.category}
            city={item.city || undefined}
            state={item.state || undefined}
            likes={item.likes}
            views={item.views}
            createdAt={item.created_at}
            reporter={{ id: item.reporter.id, name: item.reporter.full_name, username: item.reporter.username, avatarUrl: item.reporter.avatar_url || undefined }}
            isLiked={likedNews.has(item.id)}
            isFeatured={item.is_featured || false}
            onLike={() => handleLike(item.id)}
            variant={variant}
            index={index}
          />
          {showAds && shouldShowAds && (index + 1) % 3 === 0 && (() => {
            const ad = getAdForIndex(Math.floor(index / 3));
            return ad ? <AdCard ad={ad} /> : (
              <div className="p-4 border-b border-border">
                <p className="text-[10px] text-muted-foreground text-center mb-2">Advertisement</p>
                <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                  <span className="text-muted-foreground text-sm">Ad Space</span>
                </div>
              </div>
            );
          })()}
        </div>
      ))}
      {hasMore && !limit && (
        <div className="flex justify-center py-8">
          <div className="w-6 h-6 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
      )}
    </div>
  );
}
