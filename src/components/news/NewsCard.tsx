import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Play, Heart, MessageCircle, Share2, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
    verified?: boolean;
  };
  isLiked?: boolean;
  isSaved?: boolean;
  isLive?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onReporterClick?: () => void;
  variant?: "feed" | "grid";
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
  isLive = false,
  onLike,
  onComment,
  onShare,
  onReporterClick,
  variant = "feed",
}: NewsCardProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const location = [city, state].filter(Boolean).join(", ");
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: false });

  const handlePlayClick = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleWhatsAppShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/news/${id}`;
    const text = encodeURIComponent(`${caption}\n\n${url}`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  if (variant === "grid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="news-card group cursor-pointer"
        onClick={handlePlayClick}
      >
        <div className="flex gap-3">
          {/* Thumbnail */}
          <div className="relative w-28 h-20 rounded-lg overflow-hidden shrink-0 bg-muted">
            <video
              ref={videoRef}
              src={videoUrl}
              poster={thumbnailUrl}
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20">
              <div className="w-8 h-8 rounded-full bg-primary/90 flex items-center justify-center">
                <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
              </div>
            </div>
            {isLive && (
              <div className="absolute top-1 left-1">
                <LiveBadge variant="live" />
              </div>
            )}
          </div>

          {/* Text content */}
          <div className="flex-1 min-w-0 py-0.5">
            <p className="text-sm font-medium text-foreground line-clamp-3 leading-snug">
              {caption}
            </p>
            <p className="text-xs text-muted-foreground mt-1.5">
              {location && `${location} | `}{timeAgo}
            </p>
          </div>
        </div>
      </motion.div>
    );
  }

  // Feed variant - full card like Image 1 reference
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="news-card border-b border-border bg-card"
    >
      {/* Reporter Header */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <button
          onClick={onReporterClick}
          className="flex items-center gap-2.5"
        >
          <Avatar className="w-9 h-9 border border-border">
            <AvatarImage src={reporter.avatarUrl} />
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
              {reporter.name.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="text-left">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-semibold text-foreground">{reporter.name}</span>
              {reporter.verified && (
                <svg className="w-4 h-4 text-accent" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
                </svg>
              )}
            </div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button className="px-4 py-1 bg-primary text-primary-foreground text-sm font-semibold rounded-md">
            Follow
          </button>
          <button className="p-1 text-muted-foreground">
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Video / Image */}
      <div className="relative aspect-video bg-muted cursor-pointer" onClick={handlePlayClick}>
        <video
          ref={videoRef}
          src={videoUrl}
          poster={thumbnailUrl}
          className="w-full h-full object-cover"
          muted
          playsInline
          preload="metadata"
          loop
        />

        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/10">
            <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Play className="w-7 h-7 text-white ml-0.5" fill="white" />
            </div>
          </div>
        )}

        {isLive && (
          <div className="absolute top-3 left-3">
            <LiveBadge variant="live" />
          </div>
        )}
      </div>

      {/* Caption */}
      <div className="px-4 pt-3 pb-1">
        <p className="text-base font-semibold text-foreground leading-snug line-clamp-3">
          {caption}
        </p>
      </div>

      {/* Location & Time */}
      <div className="px-4 pt-1 pb-2">
        <p className="text-xs text-muted-foreground">
          {location && `${location} | `}
          {new Date(createdAt).toLocaleDateString("en-IN", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between px-4 py-2 border-t border-border/50">
        <div className="flex items-center gap-4">
          <button
            onClick={(e) => { e.stopPropagation(); onLike?.(); }}
            className="flex items-center gap-1.5"
          >
            <Heart
              className={cn("w-5 h-5", isLiked ? "text-primary fill-primary" : "text-muted-foreground")}
            />
            <span className={cn("text-sm", isLiked ? "text-primary font-medium" : "text-muted-foreground")}>
              {formatCount(likes)}
            </span>
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); onComment?.(); }}
            className="flex items-center gap-1.5"
          >
            <MessageCircle className="w-5 h-5 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">0</span>
          </button>
        </div>

        {/* WhatsApp Share */}
        <button
          onClick={handleWhatsAppShare}
          className="whatsapp-btn"
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
          </svg>
          शेयर
        </button>
      </div>
    </motion.div>
  );
}
