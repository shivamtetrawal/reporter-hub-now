import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { NewsCard } from "./NewsCard";
import { toast } from "sonner";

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
  reporter: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
}

interface NewsFeedProps {
  category?: string;
  reporterId?: string;
  showAds?: boolean;
}

export function NewsFeed({ category, reporterId, showAds = false }: NewsFeedProps) {
  const { user, profile } = useAuth();
  const [news, setNews] = useState<NewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [likedNews, setLikedNews] = useState<Set<string>>(new Set());
  
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const lastItemRef = useRef<HTMLDivElement | null>(null);

  const ITEMS_PER_PAGE = 10;

  // Fetch user's liked news
  useEffect(() => {
    if (!user) return;

    const fetchLikes = async () => {
      const { data } = await supabase
        .from("news_likes")
        .select("news_id")
        .eq("user_id", user.id);

      if (data) {
        setLikedNews(new Set(data.map(l => l.news_id)));
      }
    };

    fetchLikes();
  }, [user]);

  const fetchNews = useCallback(async (pageNum: number, refresh = false) => {
    try {
      if (refresh) setRefreshing(true);
      else if (pageNum === 0) setLoading(true);

      let query = supabase
        .from("news")
        .select(`
          id,
          video_url,
          thumbnail_url,
          caption,
          category,
          city,
          state,
          likes,
          views,
          created_at,
          reporter:profiles!news_reporter_id_fkey (
            id,
            full_name,
            username,
            avatar_url
          )
        `)
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .range(pageNum * ITEMS_PER_PAGE, (pageNum + 1) * ITEMS_PER_PAGE - 1);

      if (category) {
        query = query.eq("category", category as any);
      }

      if (reporterId) {
        query = query.eq("reporter_id", reporterId);
      }

      const { data, error } = await query;

      if (error) throw error;

      const formattedData = (data || []).map(item => ({
        ...item,
        reporter: Array.isArray(item.reporter) ? item.reporter[0] : item.reporter,
      })) as NewsItem[];

      if (refresh || pageNum === 0) {
        setNews(formattedData);
      } else {
        setNews(prev => [...prev, ...formattedData]);
      }

      setHasMore(formattedData.length === ITEMS_PER_PAGE);
      setPage(pageNum);
    } catch (error) {
      console.error("Error fetching news:", error);
      toast.error("Failed to load news");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [category, reporterId]);

  // Initial fetch
  useEffect(() => {
    fetchNews(0);
  }, [fetchNews]);

  // Infinite scroll observer
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading) {
          fetchNews(page + 1);
        }
      },
      { threshold: 0.1 }
    );

    if (lastItemRef.current) {
      observerRef.current.observe(lastItemRef.current);
    }

    return () => observerRef.current?.disconnect();
  }, [hasMore, loading, page, fetchNews]);

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("news-feed")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "news" },
        (payload) => {
          if (payload.eventType === "INSERT" && payload.new.status === "approved") {
            // Refresh feed when new approved news comes in
            fetchNews(0, true);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNews]);

  const handleLike = async (newsId: string) => {
    if (!user) {
      toast.error("Please sign in to like news");
      return;
    }

    const isLiked = likedNews.has(newsId);

    try {
      if (isLiked) {
        await supabase
          .from("news_likes")
          .delete()
          .eq("news_id", newsId)
          .eq("user_id", user.id);

        setLikedNews(prev => {
          const next = new Set(prev);
          next.delete(newsId);
          return next;
        });
      } else {
        await supabase
          .from("news_likes")
          .insert({ news_id: newsId, user_id: user.id });

        setLikedNews(prev => new Set(prev).add(newsId));
      }

      // Update local news state
      setNews(prev =>
        prev.map(n =>
          n.id === newsId
            ? { ...n, likes: n.likes + (isLiked ? -1 : 1) }
            : n
        )
      );
    } catch (error) {
      console.error("Error toggling like:", error);
      toast.error("Failed to update like");
    }
  };

  const handleShare = async (newsId: string) => {
    const url = `${window.location.origin}/news/${newsId}`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: "MSS Newz",
          text: "Check out this news!",
          url,
        });
      } catch (error) {
        // User cancelled or error
      }
    } else {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard!");
    }
  };

  const handleRefresh = () => {
    fetchNews(0, true);
  };

  if (loading && news.length === 0) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (news.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
        <p className="text-muted-foreground mb-4">No news available yet</p>
        <button
          onClick={handleRefresh}
          className="flex items-center gap-2 text-primary hover:underline"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-col items-center gap-4 px-4 py-4 feed-scroll"
    >
      {/* Pull to refresh indicator */}
      <AnimatePresence>
        {refreshing && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex items-center gap-2 text-primary"
          >
            <Loader2 className="w-4 h-4 animate-spin" />
            <span className="text-sm">Refreshing...</span>
          </motion.div>
        )}
      </AnimatePresence>

      {news.map((item, index) => (
        <div
          key={item.id}
          ref={index === news.length - 1 ? lastItemRef : null}
          className="w-full max-w-md feed-item"
        >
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
            reporter={{
              id: item.reporter.id,
              name: item.reporter.full_name,
              username: item.reporter.username,
              avatarUrl: item.reporter.avatar_url || undefined,
            }}
            isLiked={likedNews.has(item.id)}
            onLike={() => handleLike(item.id)}
            onShare={() => handleShare(item.id)}
          />

          {/* Ad placeholder for free users */}
          {showAds && (index + 1) % 3 === 0 && profile?.role === "free" && (
            <div className="w-full max-w-md mt-4 p-4 rounded-xl bg-card border border-border">
              <p className="text-xs text-muted-foreground text-center mb-2">Advertisement</p>
              <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                <span className="text-muted-foreground text-sm">Ad Space</span>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Loading more indicator */}
      {hasMore && (
        <div className="py-4">
          <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
        </div>
      )}
    </div>
  );
}
