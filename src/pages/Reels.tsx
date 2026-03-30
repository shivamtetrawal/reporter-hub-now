import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Heart, MessageCircle, Share2, Music2, Plus, ChevronUp, ChevronDown, Eye, User, Loader2 } from "lucide-react";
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
    role: string;
  };
}

export default function ReelsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [reels, setReels] = useState<Reel[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [likedReels, setLikedReels] = useState<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const touchStartY = useRef(0);

  useEffect(() => {
    fetchReels();
  }, []);

  useEffect(() => {
    if (user) fetchLikedReels();
  }, [user]);

  const fetchReels = async () => {
    const { data } = await supabase
      .from("reels")
      .select("*, profiles(full_name, username, avatar_url, role)")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(50) as any;
    setReels(data || []);
    setLoading(false);
  };

  const fetchLikedReels = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("reel_likes")
      .select("reel_id")
      .eq("user_id", user.id) as any;
    setLikedReels(new Set((data || []).map((d: any) => d.reel_id)));
  };

  // Play/pause based on current index
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (idx === currentIndex) {
        video.currentTime = 0;
        video.play().catch(() => {});
        // Increment views
        if (reels[idx]) {
          supabase.rpc("increment_reel_views", { reel_id: reels[idx].id } as any).catch(() => {});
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
    if (Math.abs(e.deltaY) > 30) {
      goToReel(e.deltaY > 0 ? "down" : "up");
    }
  }, [goToReel]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartY.current - e.changedTouches[0].clientY;
    if (Math.abs(diff) > 50) {
      goToReel(diff > 0 ? "down" : "up");
    }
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

  const canUpload = user && ["paid", "reporter", "channel", "bureau", "state_bureau", "admin"].includes(
    (user as any)?.user_metadata?.role || ""
  );

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black flex items-center justify-center z-50">
        <Loader2 className="w-8 h-8 text-white animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="fixed inset-0 bg-black flex flex-col items-center justify-center z-50 text-white">
        <Music2 className="w-16 h-16 mb-4 opacity-50" />
        <p className="text-lg font-medium mb-2">No Reels Yet</p>
        <p className="text-sm text-white/60 mb-6">Be the first to upload a reel!</p>
        <div className="flex gap-3">
          <button onClick={() => navigate("/")} className="px-4 py-2 rounded-full bg-white/10 text-sm">
            Go Home
          </button>
          <button onClick={() => navigate("/upload-reel")} className="px-4 py-2 rounded-full bg-primary text-white text-sm font-medium">
            Upload Reel
          </button>
        </div>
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
      <div className="absolute top-0 left-0 right-0 z-30 flex items-center justify-between px-4 pt-3 pb-2 bg-gradient-to-b from-black/60 to-transparent">
        <button onClick={() => navigate(-1)} className="text-white text-2xl font-bold">←</button>
        <h1 className="text-white font-bold text-lg">Reels</h1>
        <button onClick={() => navigate("/upload-reel")} className="p-2">
          <Plus className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Reel counter */}
      <div className="absolute top-14 right-4 z-30 text-white/60 text-xs">
        {currentIndex + 1}/{reels.length}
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
              onClick={(e) => {
                const v = e.currentTarget;
                v.paused ? v.play() : v.pause();
              }}
            />

            {/* Gradient overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

            {/* Right side actions */}
            {idx === currentIndex && (
              <div className="absolute right-3 bottom-32 flex flex-col items-center gap-5 z-20">
                {/* Profile */}
                <button onClick={() => navigate(`/profile/${reel.profiles?.username}`)} className="relative">
                  <Avatar className="w-10 h-10 border-2 border-white">
                    <AvatarImage src={reel.profiles?.avatar_url || ""} />
                    <AvatarFallback className="bg-primary text-white text-xs">
                      {reel.profiles?.full_name?.[0] || "U"}
                    </AvatarFallback>
                  </Avatar>
                </button>

                {/* Like */}
                <motion.button
                  whileTap={{ scale: 1.4 }}
                  onClick={() => handleLike(reel.id)}
                  className="flex flex-col items-center gap-1"
                >
                  <Heart
                    className={cn("w-7 h-7", likedReels.has(reel.id) ? "fill-red-500 text-red-500" : "text-white")}
                  />
                  <span className="text-white text-xs font-medium">{reel.likes || 0}</span>
                </motion.button>

                {/* Views */}
                <div className="flex flex-col items-center gap-1">
                  <Eye className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">{reel.views || 0}</span>
                </div>

                {/* Share */}
                <button onClick={() => handleShare(reel)} className="flex flex-col items-center gap-1">
                  <Share2 className="w-6 h-6 text-white" />
                  <span className="text-white text-xs">Share</span>
                </button>
              </div>
            )}

            {/* Bottom info */}
            {idx === currentIndex && (
              <div className="absolute left-4 right-16 bottom-20 z-20">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-white font-bold text-sm">@{reel.profiles?.username}</span>
                  {reel.profiles?.role && reel.profiles.role !== "free" && (
                    <span className="px-1.5 py-0.5 rounded text-[10px] bg-primary/80 text-white font-medium">
                      {reel.profiles.role}
                    </span>
                  )}
                </div>
                {reel.title && (
                  <p className="text-white text-sm font-medium mb-1 line-clamp-2">{reel.title}</p>
                )}
                {reel.description && (
                  <p className="text-white/70 text-xs line-clamp-2">{reel.description}</p>
                )}
              </div>
            )}
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Navigation arrows (desktop) */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-30 hidden md:flex flex-col gap-2">
        <button
          onClick={() => goToReel("up")}
          disabled={currentIndex === 0}
          className="p-2 rounded-full bg-white/10 backdrop-blur-sm text-white disabled:opacity-30 hover:bg-white/20 transition"
        >
          <ChevronUp className="w-5 h-5" />
        </button>
        <button
          onClick={() => goToReel("down")}
          disabled={currentIndex === reels.length - 1}
          className="p-2 rounded-full bg-white/10 backdrop-blur-sm text-white disabled:opacity-30 hover:bg-white/20 transition"
        >
          <ChevronDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
