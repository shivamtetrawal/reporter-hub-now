import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { History, Heart, Bookmark, Clock, Play, Eye, Trash2, Film, Video, Image as ImageIcon } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { ShimmerSkeleton } from "@/components/ui/ShimmerSkeleton";

type TabType = "history" | "liked" | "saved";

interface HistoryItem {
  id: string;
  content_id: string;
  content_type: string;
  watched_at: string;
  news?: { id: string; caption: string; thumbnail_url: string | null; video_url: string; views: number; reporter: { full_name: string; avatar_url: string | null } };
}

interface SavedItem {
  id: string;
  content_id: string;
  content_type: string;
  created_at: string;
  news?: { id: string; caption: string; thumbnail_url: string | null; video_url: string; views: number; reporter: { full_name: string; avatar_url: string | null } };
}

export default function LibraryPage() {
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>("history");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [likedNews, setLikedNews] = useState<any[]>([]);
  const [savedItems, setSavedItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    fetchData();
  }, [user, activeTab]);

  const fetchData = async () => {
    if (!user) return;
    setLoading(true);

    if (activeTab === "history") {
      const { data } = await supabase
        .from("watch_history")
        .select("id, content_id, content_type, watched_at")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(50) as any;

      if (data && data.length > 0) {
        const newsIds = data.filter((h: any) => h.content_type === "news").map((h: any) => h.content_id);
        const { data: newsData } = await supabase
          .from("news")
          .select("id, caption, thumbnail_url, video_url, views, reporter:profiles!news_reporter_id_fkey(full_name, avatar_url)")
          .in("id", newsIds.length > 0 ? newsIds : ["none"]);

        const newsMap = new Map((newsData || []).map((n: any) => [n.id, { ...n, reporter: Array.isArray(n.reporter) ? n.reporter[0] : n.reporter }]));
        setHistory(data.map((h: any) => ({ ...h, news: newsMap.get(h.content_id) })));
      } else {
        setHistory([]);
      }
    } else if (activeTab === "liked") {
      const { data } = await supabase
        .from("news_likes")
        .select("id, news_id, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);

      if (data && data.length > 0) {
        const newsIds = data.map(l => l.news_id);
        const { data: newsData } = await supabase
          .from("news")
          .select("id, caption, thumbnail_url, video_url, views, reporter:profiles!news_reporter_id_fkey(full_name, avatar_url)")
          .in("id", newsIds);

        const newsMap = new Map((newsData || []).map((n: any) => [n.id, { ...n, reporter: Array.isArray(n.reporter) ? n.reporter[0] : n.reporter }]));
        setLikedNews(data.map(l => ({ ...l, news: newsMap.get(l.news_id) })));
      } else {
        setLikedNews([]);
      }
    } else if (activeTab === "saved") {
      const { data } = await supabase
        .from("saved_items")
        .select("id, content_id, content_type, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50) as any;

      if (data && data.length > 0) {
        const newsIds = data.filter((s: any) => s.content_type === "news").map((s: any) => s.content_id);
        const { data: newsData } = await supabase
          .from("news")
          .select("id, caption, thumbnail_url, video_url, views, reporter:profiles!news_reporter_id_fkey(full_name, avatar_url)")
          .in("id", newsIds.length > 0 ? newsIds : ["none"]);

        const newsMap = new Map((newsData || []).map((n: any) => [n.id, { ...n, reporter: Array.isArray(n.reporter) ? n.reporter[0] : n.reporter }]));
        setSavedItems(data.map((s: any) => ({ ...s, news: newsMap.get(s.content_id) })));
      } else {
        setSavedItems([]);
      }
    }
    setLoading(false);
  };

  const clearHistory = async () => {
    if (!user) return;
    await supabase.from("watch_history").delete().eq("user_id", user.id) as any;
    setHistory([]);
    toast.success("History cleared");
  };

  const removeSavedItem = async (itemId: string) => {
    await supabase.from("saved_items").delete().eq("id", itemId) as any;
    setSavedItems(prev => prev.filter(s => s.id !== itemId));
    toast.success("Removed from saved");
  };

  if (!user) {
    return (
      <AppLayout headerTitle="Library">
        <div className="flex flex-col items-center justify-center h-[50vh] text-center px-4">
          <History className="w-12 h-12 text-muted-foreground mb-3" />
          <p className="text-muted-foreground mb-4">Sign in to see your library</p>
          <Button onClick={() => navigate("/auth")}>Sign In</Button>
        </div>
      </AppLayout>
    );
  }

  const tabs = [
    { key: "history" as const, label: "History", icon: History },
    { key: "liked" as const, label: "Liked", icon: Heart },
    { key: "saved" as const, label: "Saved", icon: Bookmark },
  ];

  const ContentCard = ({ item, timestamp }: { item: any; timestamp: string }) => {
    if (!item) return null;
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex gap-3 p-3 hover:bg-muted/50 rounded-xl transition-colors cursor-pointer"
        onClick={() => navigate(`/news/${item.id}`)}
      >
        <div className="relative w-40 aspect-video rounded-lg overflow-hidden bg-muted shrink-0">
          {item.thumbnail_url ? (
            <img src={item.thumbnail_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <video src={item.video_url} className="w-full h-full object-cover" preload="metadata" />
          )}
          <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/30">
            <Play className="w-8 h-8 text-white" fill="white" />
          </div>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium line-clamp-2 leading-snug">{item.caption}</p>
          <p className="text-xs text-muted-foreground mt-1">{item.reporter?.full_name}</p>
          <div className="flex items-center gap-2 mt-1 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" />{item.views}</span>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(timestamp), { addSuffix: true })}</span>
          </div>
        </div>
      </motion.div>
    );
  };

  const currentItems = activeTab === "history"
    ? history
    : activeTab === "liked"
    ? likedNews
    : savedItems;

  return (
    <AppLayout headerTitle="Library" showSearch={false}>
      {/* Tabs */}
      <div className="flex border-b border-border sticky top-[52px] z-20 bg-background">
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={cn(
              "flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-colors relative",
              activeTab === tab.key ? "text-foreground" : "text-muted-foreground"
            )}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            {activeTab === tab.key && (
              <motion.div layoutId="lib-tab" className="absolute bottom-0 inset-x-4 h-0.5 bg-primary rounded-full" />
            )}
          </button>
        ))}
      </div>

      {/* Actions */}
      {activeTab === "history" && history.length > 0 && (
        <div className="flex justify-end px-4 py-2">
          <Button variant="ghost" size="sm" className="text-xs text-destructive" onClick={clearHistory}>
            <Trash2 className="w-3 h-3 mr-1" /> Clear All
          </Button>
        </div>
      )}

      {/* Content */}
      <div className="px-2 pb-20">
        {loading ? (
          <div className="space-y-3 p-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="flex gap-3">
                <div className="w-40 aspect-video shimmer rounded-lg" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 shimmer w-full" />
                  <div className="h-3 shimmer w-2/3" />
                  <div className="h-3 shimmer w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : currentItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            {activeTab === "history" && <History className="w-12 h-12 text-muted-foreground/50 mb-3" />}
            {activeTab === "liked" && <Heart className="w-12 h-12 text-muted-foreground/50 mb-3" />}
            {activeTab === "saved" && <Bookmark className="w-12 h-12 text-muted-foreground/50 mb-3" />}
            <p className="text-sm text-muted-foreground">
              {activeTab === "history" ? "No watch history yet" : activeTab === "liked" ? "No liked videos yet" : "No saved items yet"}
            </p>
            <Button variant="ghost" size="sm" className="mt-3 text-primary" onClick={() => navigate("/")}>
              Browse Content
            </Button>
          </div>
        ) : (
          <div className="space-y-1">
            {activeTab === "history" && history.map(h => (
              <ContentCard key={h.id} item={h.news} timestamp={h.watched_at} />
            ))}
            {activeTab === "liked" && likedNews.map(l => (
              <ContentCard key={l.id} item={l.news} timestamp={l.created_at} />
            ))}
            {activeTab === "saved" && savedItems.map(s => (
              <div key={s.id} className="relative">
                <ContentCard item={s.news} timestamp={s.created_at} />
                <button
                  onClick={(e) => { e.stopPropagation(); removeSavedItem(s.id); }}
                  className="absolute top-3 right-3 p-1.5 rounded-full bg-background/80 hover:bg-destructive/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
