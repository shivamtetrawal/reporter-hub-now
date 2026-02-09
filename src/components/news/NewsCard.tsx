import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Play, Pause, Heart, MessageCircle, Share2, MoreHorizontal, MapPin, Eye, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import breakingFrame from "@/assets/news-frame-breaking.png";
import liveFrame from "@/assets/news-frame-live.png";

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
  isFeatured?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onReporterClick?: () => void;
  variant?: "feed" | "grid" | "compact";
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
  isFeatured = false,
  onLike,
  onComment,
  onShare,
  onReporterClick,
  variant = "feed",
}: NewsCardProps) {
  const navigate = useNavigate();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const location = [city, state].filter(Boolean).join(", ");
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: false });

  const handlePlayClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleCardClick = () => {
    navigate(`/news/${id}`);
  };

  const handleWhatsAppShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/news/${id}`;
    const text = encodeURIComponent(`📰 ${caption}\n\n👉 ${url}\n\nvia MSS Newz`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  // Compact card for desktop grids
  if (variant === "compact") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        whileHover={{ y: -2 }}
        className="news-card group cursor-pointer rounded-xl overflow-hidden bg-card border border-border hover:border-primary/30 hover:shadow-card transition-all"
        onClick={handleCardClick}
      >
        {/* Video Thumbnail */}
        <div className="relative aspect-video bg-muted overflow-hidden">
          <video
            ref={videoRef}
            src={videoUrl}
            poster={thumbnailUrl}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            muted
            playsInline
            preload="metadata"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          
          {/* Play Button */}
          <div className="absolute inset-0 flex items-center justify-center opacity-80 group-hover:opacity-100 transition-opacity">
            <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
              <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          </div>

          {/* Badges */}
          {isLive && (
            <div className="absolute top-2 left-2 z-10">
              <LiveBadge variant="live" />
            </div>
          )}
          {isFeatured && !isLive && (
            <div className="absolute top-2 left-2 z-10">
              <LiveBadge variant="breaking" />
            </div>
          )}

          {/* Duration & Views */}
          <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between z-10">
            <div className="flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-sm">
              <Eye className="w-2.5 h-2.5 text-white/80" />
              <span className="text-[9px] text-white/90 font-medium">{formatCount(views)}</span>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-black/60 text-[9px] text-white font-medium">0:60</span>
          </div>
        </div>

        {/* Content */}
        <div className="p-3">
          <div className="flex items-center gap-1.5 mb-2">
            <CategoryBadge category={category} size="sm" />
            {location && (
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                <MapPin className="w-2.5 h-2.5" />
                {location}
              </span>
            )}
          </div>

          <p className="text-[13px] font-semibold text-foreground line-clamp-2 leading-snug mb-2.5">
            {caption}
          </p>

          {/* Reporter & Meta */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="w-6 h-6 border border-border">
                <AvatarImage src={reporter.avatarUrl} />
                <AvatarFallback className="bg-primary/10 text-primary text-[9px] font-semibold">
                  {reporter.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="text-[11px] text-muted-foreground truncate">{reporter.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                <Heart className={cn("w-3 h-3", isLiked && "text-primary fill-primary")} />
                {formatCount(likes)}
              </span>
              <span className="text-[10px] text-muted-foreground">{timeAgo}</span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // Grid variant (small horizontal card)
  if (variant === "grid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="news-card group cursor-pointer px-4 py-2.5"
        onClick={handleCardClick}
      >
        <div className="flex gap-3">
          {/* Thumbnail */}
          <div className="relative w-[120px] h-[80px] rounded-xl overflow-hidden shrink-0 bg-muted">
            <video
              ref={videoRef}
              src={videoUrl}
              poster={thumbnailUrl}
              className="w-full h-full object-cover"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
              <div className="w-8 h-8 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
                <Play className="w-3.5 h-3.5 text-primary-foreground ml-0.5" fill="currentColor" />
              </div>
            </div>
            {isLive && (
              <div className="absolute top-1.5 left-1.5">
                <LiveBadge variant="live" />
              </div>
            )}
            <div className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/60 text-[9px] text-white font-medium">
              0:60
            </div>
          </div>

          {/* Text content */}
          <div className="flex-1 min-w-0 py-0.5">
            <p className="text-[13px] font-medium text-foreground line-clamp-3 leading-[1.4]">
              {caption}
            </p>
            <div className="flex items-center gap-1.5 mt-2 text-[11px] text-muted-foreground">
              {location && (
                <>
                  <MapPin className="w-3 h-3" />
                  <span className="truncate">{location}</span>
                  <span>•</span>
                </>
              )}
              <span>{timeAgo}</span>
            </div>
            <div className="flex items-center gap-3 mt-1.5">
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Eye className="w-3 h-3" />{formatCount(views)}
              </span>
              <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                <Heart className={cn("w-3 h-3", isLiked && "text-primary fill-primary")} />{formatCount(likes)}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }

  // Feed variant - full card with overlay frames
  const overlayFrame = isLive ? liveFrame : isFeatured ? breakingFrame : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="news-card border-b border-border bg-card"
    >
      {/* Reporter Header */}
      <div className="flex items-center justify-between px-4 py-2.5">
        <button
          onClick={(e) => { e.stopPropagation(); onReporterClick?.(); }}
          className="flex items-center gap-2.5"
        >
          <Avatar className="w-9 h-9 border-2 border-border">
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
            <span className="text-[11px] text-muted-foreground">
              {location && `${location} • `}{timeAgo} ago
            </span>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <CategoryBadge category={category} size="sm" />
          <button className="px-3.5 py-1 bg-primary text-primary-foreground text-xs font-semibold rounded-full hover:bg-primary/90 transition-colors">
            Follow
          </button>
          <button className="p-1 text-muted-foreground hover:text-foreground transition-colors">
            <MoreHorizontal className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Video / Image with Frame Overlay */}
      <div className="relative aspect-video bg-muted cursor-pointer" onClick={handleCardClick}>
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

        {/* PNG Frame Overlay */}
        {overlayFrame && (
          <img
            src={overlayFrame}
            alt=""
            className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10"
          />
        )}

        {/* Bottom gradient for text readability */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/70 to-transparent pointer-events-none z-20" />

        {/* Play/Pause button */}
        {!isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center z-30" onClick={handlePlayClick}>
            <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center hover:bg-black/50 transition-colors">
              <Play className="w-7 h-7 text-white ml-0.5" fill="white" />
            </div>
          </div>
        )}
        {isPlaying && (
          <div className="absolute inset-0 flex items-center justify-center z-30 opacity-0 hover:opacity-100 transition-opacity" onClick={handlePlayClick}>
            <div className="w-14 h-14 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center">
              <Pause className="w-7 h-7 text-white" fill="white" />
            </div>
          </div>
        )}

        {/* Badges */}
        {isLive && (
          <div className="absolute top-3 left-3 z-30">
            <LiveBadge variant="live" />
          </div>
        )}
        {isFeatured && !isLive && (
          <div className="absolute top-3 left-3 z-30">
            <LiveBadge variant="breaking" />
          </div>
        )}

        {/* Bottom overlay info */}
        <div className="absolute bottom-0 inset-x-0 p-3 z-30">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-black/50 backdrop-blur-sm">
              <Eye className="w-3 h-3 text-white/80" />
              <span className="text-[10px] text-white/90 font-medium">{formatCount(views)} views</span>
            </div>
            {location && (
              <div className="flex items-center gap-1 px-2 py-0.5 rounded bg-black/50 backdrop-blur-sm">
                <MapPin className="w-3 h-3 text-white/80" />
                <span className="text-[10px] text-white/90 font-medium">{location}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Caption */}
      <div className="px-4 pt-3 pb-1.5 cursor-pointer" onClick={handleCardClick}>
        <p className="text-[15px] font-semibold text-foreground leading-snug line-clamp-3">
          {caption}
        </p>
      </div>

      {/* Date */}
      <div className="px-4 pb-2">
        <p className="text-[11px] text-muted-foreground">
          {new Date(createdAt).toLocaleDateString("en-IN", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })}
        </p>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between px-4 py-2.5 border-t border-border/50">
        <div className="flex items-center gap-5">
          <button
            onClick={(e) => { e.stopPropagation(); onLike?.(); }}
            className="flex items-center gap-1.5 group/like"
          >
            <Heart
              className={cn(
                "w-[22px] h-[22px] transition-all",
                isLiked ? "text-primary fill-primary scale-110" : "text-muted-foreground group-hover/like:text-primary"
              )}
            />
            <span className={cn("text-sm font-medium", isLiked ? "text-primary" : "text-muted-foreground")}>
              {formatCount(likes)}
            </span>
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); handleCardClick(); }}
            className="flex items-center gap-1.5 group/comment"
          >
            <MessageCircle className="w-[22px] h-[22px] text-muted-foreground group-hover/comment:text-accent transition-colors" />
            <span className="text-sm text-muted-foreground">0</span>
          </button>

          <button
            onClick={(e) => { e.stopPropagation(); onShare?.(); }}
            className="group/share"
          >
            <Share2 className="w-[22px] h-[22px] text-muted-foreground group-hover/share:text-foreground transition-colors" />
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
