import { Play } from "lucide-react";
import { cn } from "@/lib/utils";

interface VideoThumbnailProps {
  thumbnailUrl?: string | null;
  videoUrl?: string;
  duration?: string;
  watchProgress?: number; // 0-100
  className?: string;
  onClick?: () => void;
}

export function VideoThumbnail({ thumbnailUrl, videoUrl, duration, watchProgress, className, onClick }: VideoThumbnailProps) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "relative aspect-video bg-muted rounded-xl overflow-hidden cursor-pointer group",
        className
      )}
    >
      {thumbnailUrl ? (
        <img src={thumbnailUrl} alt="" className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
      ) : videoUrl ? (
        <video src={videoUrl} className="w-full h-full object-cover" muted playsInline preload="metadata" />
      ) : (
        <div className="w-full h-full bg-muted flex items-center justify-center">
          <Play className="w-8 h-8 text-muted-foreground/40" />
        </div>
      )}

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
        <Play className="w-10 h-10 text-white opacity-0 group-hover:opacity-100 transition-opacity drop-shadow-lg" fill="white" />
      </div>

      {/* Duration badge */}
      {duration && (
        <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 bg-black/80 text-white text-[11px] font-medium rounded">
          {duration}
        </span>
      )}

      {/* Watch progress bar */}
      {watchProgress !== undefined && watchProgress > 0 && (
        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/30">
          <div className="h-full bg-primary" style={{ width: `${watchProgress}%` }} />
        </div>
      )}
    </div>
  );
}
