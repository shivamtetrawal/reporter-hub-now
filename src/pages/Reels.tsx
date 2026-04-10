import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, Share2, Eye, Loader2, ChevronUp, ChevronDown, ArrowLeft, Sparkles } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface Reel {
  id: string;
  user_id: string;
  title: string | null;
  description: string | null;
  video_url: string;
  thumbnail_url: string | null;
  views: number;
  likes: number;
  created_at: string;
  profiles?: {
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
}

const PAGE_SIZE = 15;

export default function ReelsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reels, setReels] = useState<Reel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [likedReels, setLikedReels] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const touchStartY = useRef(0);

  const fetchReels = useCallback(async (offset: number, append = false) => {
    if (append) setLoadingMore(true); else setLoading(true);
    const { data } = await supabase
      .from("reels")
      .select("*, profiles(full_name, username, avatar_url)")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1) as any;
    const items = data || [];
    if (append) {
      setReels(prev => [...prev, ...items]);
    } else {
      setReels(items);
    }
    setHasMore(items.length === PAGE_SIZE);
    if (append) setLoadingMore(false); else setLoading(false);
  }, []);

  useEffect(() => { fetchReels(0); }, [fetchReels]);
  useEffect(() => { if (user) fetchLikedReels(); }, [user]);

  // Load more when near the end
  useEffect(() => {
    if (currentIndex >= reels.length - 3 && hasMore && !loadingMore && reels.length > 0) {
      fetchReels(reels.length, true);
    }
  }, [currentIndex, reels.length, hasMore, loadingMore, fetchReels]);

  const fetchLikedReels = async () => {
    if (!user) return;
    const { data } = await supabase.from("reel_likes").select("reel_id").eq("user_id", user.id) as any;
    setLikedReels(new Set((data || []).map((d: any) => d.reel_id)));
  };

  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (idx === currentIndex) {
        video.currentTime = 0;
        video.play().catch(() => {});
        if (reels[idx]) {
          supabase.rpc("increment_reel_views", { reel_id: reels[idx].id } as any).then(() => {});
        }
      } else {
        video.pause();
      }
    });
  }, [currentIndex, reels]);

  const goToReel = useCallback((direction: "up" | "down") => {
    setCurrentIndex(prev => {
      if (direction === "up" && prev > 0) return prev - 1;
      if (direction === "down" && prev < reels.length - 1) return prev + 1;
      return prev;
    });
  }, [reels.length]);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    if (Math.abs(e.deltaY) > 30) goToReel(e.deltaY > 0 ? "down" : "up");
  }, [goToReel]);

  const handleTouchStart = (e: React.TouchEvent) => { touchStartY.current = e.touches[0].clientY; };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) goToReel(diff > 0 ? "down" : "up");
  };

  const handleLike = async (reelId: string) => {
    if (!user) { toast.error("Please sign in to like"); return; }
    const isLiked = likedReels.has(reelId);
    if (isLiked) {
      await supabase.from("reel_likes").delete().eq("reel_id", reelId).eq("user_id", user.id) as any;
      setLikedReels(prev => { const n = new Set(prev); n.delete(reelId); return n; });
      setReels(prev => prev.map(r => r.id === reelId ? { ...r, likes: Math.max(0, r.likes - 1) } : r));
    } else {
      await supabase.from("reel_likes").insert({ reel_id: reelId, user_id: user.id }) as any;
      setLikedReels(prev => new Set(prev).add(reelId));
      setReels(prev => prev.map(r => r.id === reelId ? { ...r, likes: r.likes + 1 } : r));
    }
  };

  const handleShare = async (reel: Reel) => {
    try {
      await navigator.share({ title: reel.title || "MSS Newz Reel", url: window.location.href });
    } catch {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Link copied!");
    }
  };

  const formatCount = (n: number) => {
    if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
    if (n >= 1000) return (n / 1000).toFixed(1) + "K";
    return String(n);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-12 h-12 rounded-full border-2 border-primary/30 border-t-primary animate-spin" />
            <Sparkles className="w-5 h-5 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-white/60 text-sm font-medium">Loading Reels...</p>
        </div>
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50 text-white">
        <div className="relative mb-6">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center">
            <Sparkles className="w-10 h-10 text-primary/60" />
          </div>
        </div>
        <p className="text-xl font-bold mb-2 bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">No Reels Yet</p>
        <p className="text-sm text-white/40 mb-8">Be the first to share something amazing!</p>
        <button onClick={() => navigate("/")} className="px-6 py-2.5 rounded-full bg-white/10 backdrop-blur-sm text-white text-sm font-medium border border-white/10 hover:bg-white/20 transition-all">
          Go Home
        </button>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 bg-black z-50 overflow-hidden select-none"
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top bar */}
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-8 bg-gradient-to-b from-black/70 via-black/30 to-transparent">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full bg-white/10 backdrop-blur-md border border-white/10 hover:bg-white/20 transition-all">
          <ArrowLeft className="w-5 h-5 text-white" />
        </button>
        <h1 className="text-white font-bold text-lg tracking-wide">
          <span className="bg-gradient-to-r from-white to-white/60 bg-clip-text text-transparent">Reels</span>
        </h1>
        <div className="w-9" />
      </div>

      {/* Reels */}
      <AnimatePresence mode="wait">
        {reels.map((reel, idx) => (
          <motion.div
            key={reel.id}
            className={cn(
              "absolute inset-0 flex items-center justify-center",
              idx !== currentIndex && "pointer-events-none"
            )}
            initial={{ y: idx > currentIndex ? "100%" : "-100%" }}
            animate={{ y: idx === currentIndex ? 0 : idx > currentIndex ? "100%" : "-100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
          >
            <video
              ref={el => { if (el) videoRefs.current.set(idx, el); }}
              src={reel.video_url}
              className="w-full h-full object-contain"
              loop
              muted={idx !== currentIndex}
              playsInline
              preload={Math.abs(idx - currentIndex) <= 1 ? "auto" : "none"}
              poster={reel.thumbnail_url || undefined}
              onClick={(e) => { const v = e.currentTarget; v.paused ? v.play() : v.pause(); }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent pointer-events-none" />
            <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-transparent pointer-events-none h-24" />

            {/* Right side actions */}
            {idx === currentIndex && (
              <div className="absolute right-3 bottom-28 flex flex-col items-center gap-6 z-20">
                <motion.button whileTap={{ scale: 0.9 }} onClick={() => navigate(`/profile/${reel.profiles?.username}`)} className="relative">
                  <div className="p-0.5 rounded-full bg-gradient-to-br from-primary to-primary/50">
                    <Avatar className="w-11 h-11 border-2 border-black">
                      <AvatarImage src={reel.profiles?.avatar_url || ""} />
                      <AvatarFallback className="bg-primary/20 text-white text-xs font-bold">{reel.profiles?.full_name?.[0] || "U"}</AvatarFallback>
                    </Avatar>
                  </div>
                </motion.button>

                <motion.button whileTap={{ scale: 1.3 }} onClick={() => handleLike(reel.id)} className="flex flex-col items-center gap-1">
                  <div className={cn("p-2.5 rounded-full transition-all", likedReels.has(reel.id) ? "bg-primary/20" : "bg-white/10 backdrop-blur-sm")}>
                    <Heart className={cn("w-6 h-6", likedReels.has(reel.id) ? "fill-primary text-primary" : "text-white")} />
                  </div>
                  <span className="text-white text-[11px] font-semibold">{formatCount(reel.likes || 0)}</span>
                </motion.button>

                <div className="flex flex-col items-center gap-1">
                  <div className="p-2.5 rounded-full bg-white/10 backdrop-blur-sm">
                    <Eye className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-white/70 text-[11px] font-medium">{formatCount(reel.views || 0)}</span>
                </div>

                <motion.button whileTap={{ scale: 0.9 }} onClick={() => handleShare(reel)} className="flex flex-col items-center gap-1">
                  <div className="p-2.5 rounded-full bg-white/10 backdrop-blur-sm">
                    <Share2 className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-white/70 text-[11px] font-medium">Share</span>
                </motion.button>
              </div>
            )}

            {/* Bottom info */}
            {idx === currentIndex && (
              <div className="absolute left-4 right-20 bottom-16 z-20">
                <div className="flex items-center gap-2.5 mb-2.5">
                  <span className="text-white font-bold text-sm">@{reel.profiles?.username}</span>
                </div>
                {reel.title && <p className="text-white text-sm font-semibold mb-1 line-clamp-2 leading-snug">{reel.title}</p>}
                {reel.description && <p className="text-white/50 text-xs line-clamp-2 leading-relaxed">{reel.description}</p>}
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Loading more indicator */}
      {loadingMore && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-40">
          <div className="flex items-center gap-2 bg-black/60 backdrop-blur-sm rounded-full px-4 py-2">
            <Loader2 className="w-4 h-4 text-primary animate-spin" />
            <span className="text-white/70 text-xs">Loading more...</span>
          </div>
        </div>
      )}

      {/* Navigation arrows (desktop) */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col gap-3">
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => goToReel("up")} disabled={currentIndex === 0}
          className="p-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white disabled:opacity-20 hover:bg-white/20 transition-all">
          <ChevronUp className="w-5 h-5" />
        </motion.button>
        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => goToReel("down")} disabled={currentIndex === reels.length - 1}
          className="p-2.5 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-white disabled:opacity-20 hover:bg-white/20 transition-all">
          <ChevronDown className="w-5 h-5" />
        </motion.button>
      </div>

      {/* Progress dots */}
      <div className="absolute left-2 top-1/2 -translate-y-1/2 z-30 flex flex-col gap-1">
        {reels.slice(Math.max(0, currentIndex - 3), currentIndex + 4).map((_, i) => {
          const actualIdx = Math.max(0, currentIndex - 3) + i;
          return (
            <div key={actualIdx} className={cn("rounded-full transition-all duration-300", actualIdx === currentIndex ? "w-1 h-4 bg-primary" : "w-1 h-1 bg-white/20")} />
          );
        })}
      </div>
    </div>
  );
}
