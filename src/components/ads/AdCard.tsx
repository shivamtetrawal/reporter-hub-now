import { useEffect, useRef, useState } from "react";
import { ExternalLink, X, Volume2, VolumeX } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface Ad {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  video_url?: string | null;
  target_url: string;
  cta_label: string;
  ad_format?: string;
}

interface AdCardProps {
  ad: Ad;
  variant?: "feed" | "banner" | "compact" | "full_page" | "portrait" | "landscape";
  className?: string;
  onClose?: () => void;
  showClose?: boolean;
}

export function AdCard({ ad, variant = "feed", className, onClose, showClose = true }: AdCardProps) {
  const { user } = useAuth();
  const impressionLogged = useRef(false);
  const [muted, setMuted] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!impressionLogged.current) {
      impressionLogged.current = true;
      supabase.from("ad_impressions").insert({ ad_id: ad.id, user_id: user?.id || null } as any).then(() => {});
    }
  }, [ad.id]);

  const handleClick = async () => {
    await supabase.from("ad_clicks").insert({ ad_id: ad.id, user_id: user?.id || null } as any);
    window.open(ad.target_url, "_blank", "noopener,noreferrer");
  };

  const isVideo = !!ad.video_url;
  const format = ad.ad_format || "landscape";

  const aspectClass = format === "portrait" ? "aspect-[9/16]" 
    : format === "square" ? "aspect-square" 
    : format === "full_page" ? "aspect-[9/16] max-h-[70vh]" 
    : "aspect-[2/1]";

  const CloseButton = showClose && onClose ? (
    <button
      onClick={(e) => { e.stopPropagation(); onClose(); }}
      className="absolute top-2 right-2 z-20 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 transition-colors"
    >
      <X className="w-3.5 h-3.5" />
    </button>
  ) : null;

  if (variant === "banner") {
    return (
      <div className={cn("relative rounded-xl overflow-hidden cursor-pointer group", className)} onClick={handleClick}>
        {CloseButton}
        {isVideo ? (
          <video ref={videoRef} src={ad.video_url!} className="w-full h-20 object-cover" autoPlay muted={muted} loop playsInline />
        ) : (
          <img src={ad.image_url} alt={ad.title} className="w-full h-20 object-cover" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-black/40 flex items-center px-4">
          <div className="flex-1">
            <p className="text-xs font-bold text-white">{ad.title}</p>
            <p className="text-[10px] text-white/70 line-clamp-1">{ad.description}</p>
          </div>
          <span className="px-3 py-1.5 bg-primary text-primary-foreground text-[10px] font-bold rounded-full group-hover:scale-105 transition-transform">
            {ad.cta_label || "Learn More"}
          </span>
        </div>
        <span className="absolute top-1 left-1 text-[8px] bg-black/50 text-white/60 px-1.5 py-0.5 rounded">Sponsored</span>
        {isVideo && (
          <button onClick={(e) => { e.stopPropagation(); setMuted(!muted); }} className="absolute bottom-1 right-1 p-1 rounded-full bg-black/50 text-white z-10">
            {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </button>
        )}
      </div>
    );
  }

  if (variant === "compact") {
    return (
      <div className={cn("relative rounded-lg overflow-hidden cursor-pointer group border border-border", className)} onClick={handleClick}>
        {CloseButton}
        <div className="flex items-center gap-3 p-2 bg-card">
          <div className="w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-muted">
            {isVideo ? (
              <video src={ad.video_url!} className="w-full h-full object-cover" muted playsInline preload="metadata" />
            ) : (
              <img src={ad.image_url} alt={ad.title} className="w-full h-full object-cover" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Sponsored</p>
            <p className="text-xs font-semibold line-clamp-1">{ad.title}</p>
            {ad.description && <p className="text-[10px] text-muted-foreground line-clamp-1">{ad.description}</p>}
          </div>
          <span className="px-2.5 py-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full shrink-0">
            {ad.cta_label || "Visit"}
          </span>
        </div>
      </div>
    );
  }

  // Full page / portrait / landscape / default feed
  return (
    <div className={cn("border-b border-border p-4 relative", className)}>
      {CloseButton}
      <p className="text-[10px] text-muted-foreground text-center mb-2 tracking-wider uppercase">Sponsored</p>
      <div className="rounded-xl overflow-hidden cursor-pointer group card-hover-lift" onClick={handleClick}>
        <div className={cn("relative bg-muted", aspectClass)}>
          {isVideo ? (
            <>
              <video 
                ref={videoRef} 
                src={ad.video_url!} 
                className="w-full h-full object-cover" 
                autoPlay muted={muted} loop playsInline 
                poster={ad.image_url}
              />
              <button 
                onClick={(e) => { e.stopPropagation(); setMuted(!muted); }} 
                className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white z-10 hover:bg-black/80"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </>
          ) : (
            <img src={ad.image_url} alt={ad.title} className="w-full h-full object-cover" />
          )}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-3">
            <p className="text-sm font-bold text-white">{ad.title}</p>
            {ad.description && <p className="text-[11px] text-white/70 line-clamp-2 mt-0.5">{ad.description}</p>}
          </div>
        </div>
        <div className="flex items-center justify-between bg-card px-3 py-2.5 border border-t-0 border-border rounded-b-xl">
          <span className="text-[10px] text-muted-foreground">Ad • {(() => { try { return new URL(ad.target_url).hostname; } catch { return "link"; } })()}</span>
          <span className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full group-hover:scale-105 transition-transform">
            {ad.cta_label || "Learn More"} <ExternalLink className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
}
