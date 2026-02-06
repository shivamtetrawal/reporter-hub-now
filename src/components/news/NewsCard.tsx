import { useRef, useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Volume2, VolumeX, Heart, MessageCircle, Share2, Bookmark, MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";

interface NewsCardProps {
  id: string;
  videoUrl: string;
  thumbnailUrl?: string;
  caption: string;
  category: string;
  city?: string;
  state?: string;
  likes: number;
  views: number;
  createdAt: string;
  reporter: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
  };
  isLiked?: boolean;
  isSaved?: boolean;
  isLive?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onReporterClick?: () => void;
}

export function NewsCard({
  id,
  videoUrl,
  thumbnailUrl,
  caption,
  category,
  city,
  state,
  likes,
  views,
  createdAt,
  reporter,
  isLiked = false,
  isSaved = false,
  isLive = false,
  onLike,
  onComment,
  onShare,
  onSave,
  onReporterClick,
}: NewsCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      const progress = (video.currentTime / video.duration) * 100;
      setProgress(progress);
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    return () => video.removeEventListener("timeupdate", handleTimeUpdate);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;

    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const formatCount = (count: number) => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="relative w-full aspect-[9/16] max-h-[calc(100vh-140px)] bg-card rounded-2xl overflow-hidden news-card"
    >
      {/* Video Container */}
      <div 
        className="absolute inset-0 video-frame cursor-pointer"
        onClick={togglePlay}
      >
        <video
          ref={videoRef}
          src={videoUrl}
          poster={thumbnailUrl}
          className="w-full h-full object-cover"
          loop
          muted={isMuted}
          playsInline
          preload="metadata"
        />

        {/* Play/Pause Overlay */}
        <AnimatePresence>
          {!isPlaying && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute inset-0 flex items-center justify-center bg-black/30 z-20"
            >
              <div className="w-16 h-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                <Play className="w-8 h-8 text-white ml-1" fill="white" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20 z-20">
          <motion.div
            className="h-full bg-primary"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Breaking News Frame Overlay */}
      <div className="absolute inset-0 pointer-events-none z-10">
        {/* Top Frame */}
        <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {isLive && <LiveBadge variant="live" />}
              <CategoryBadge category={category} size="sm" />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={(e) => { e.stopPropagation(); toggleMute(); }}
                className="pointer-events-auto p-2 rounded-full bg-black/40 backdrop-blur-sm"
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-white" /> : <Volume2 className="w-4 h-4 text-white" />}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Frame - Breaking News Style */}
        <div className="absolute bottom-0 left-0 right-0">
          {/* Location ticker */}
          <div className="bg-primary/90 px-3 py-1">
            <p className="text-xs text-white font-medium tracking-wide uppercase">
              {city && state ? `${city}, ${state}` : state || "India"} • {formatDistanceToNow(new Date(createdAt), { addSuffix: true })}
            </p>
          </div>
          
          {/* Caption area */}
          <div className="bg-gradient-to-t from-black via-black/95 to-black/80 p-4">
            {/* Reporter info */}
            <button
              onClick={(e) => { e.stopPropagation(); onReporterClick?.(); }}
              className="pointer-events-auto flex items-center gap-3 mb-3"
            >
              <Avatar className="w-10 h-10 border-2 border-primary">
                <AvatarImage src={reporter.avatarUrl} />
                <AvatarFallback className="bg-primary/20 text-primary text-sm">
                  {reporter.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="text-white font-medium text-sm">{reporter.name}</p>
                <p className="text-white/60 text-xs">@{reporter.username}</p>
              </div>
            </button>

            {/* Caption */}
            <p className="text-white text-sm leading-relaxed line-clamp-2 mb-2">
              {caption}
            </p>

            {/* Stats */}
            <div className="flex items-center gap-4 text-white/60 text-xs">
              <span>{formatCount(views)} views</span>
              <span>{formatCount(likes)} likes</span>
            </div>
          </div>
        </div>
      </div>

      {/* Action Buttons (Right Side) */}
      <div className="absolute right-3 bottom-40 flex flex-col items-center gap-4 z-30">
        <button
          onClick={(e) => { e.stopPropagation(); onLike?.(); }}
          className="flex flex-col items-center gap-1 pointer-events-auto"
        >
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-sm transition-all",
            isLiked ? "bg-primary" : "bg-white/10 hover:bg-white/20"
          )}>
            <Heart className={cn("w-6 h-6", isLiked ? "text-white fill-white" : "text-white")} />
          </div>
          <span className="text-white text-xs font-medium">{formatCount(likes)}</span>
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onComment?.(); }}
          className="flex flex-col items-center gap-1 pointer-events-auto"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center backdrop-blur-sm transition-all">
            <MessageCircle className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium">Comment</span>
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onShare?.(); }}
          className="flex flex-col items-center gap-1 pointer-events-auto"
        >
          <div className="w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center backdrop-blur-sm transition-all">
            <Share2 className="w-6 h-6 text-white" />
          </div>
          <span className="text-white text-xs font-medium">Share</span>
        </button>

        <button
          onClick={(e) => { e.stopPropagation(); onSave?.(); }}
          className="flex flex-col items-center gap-1 pointer-events-auto"
        >
          <div className={cn(
            "w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-sm transition-all",
            isSaved ? "bg-news-gold" : "bg-white/10 hover:bg-white/20"
          )}>
            <Bookmark className={cn("w-6 h-6", isSaved ? "text-white fill-white" : "text-white")} />
          </div>
          <span className="text-white text-xs font-medium">Save</span>
        </button>
      </div>
    </motion.div>
  );
}
