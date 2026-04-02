import { useEffect, useRef } from "react";
import { ExternalLink } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";

interface Ad {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  target_url: string;
  cta_label: string;
}

interface AdCardProps {
  ad: Ad;
  variant?: "feed" | "banner" | "compact";
  className?: string;
}

export function AdCard({ ad, variant = "feed", className }: AdCardProps) {
  const { user } = useAuth();
  const impressionLogged = useRef(false);

  useEffect(() => {
    if (!impressionLogged.current) {
      impressionLogged.current = true;
      supabase.from("ad_impressions").insert({ ad_id: ad.id, user_id: user?.id || null } as any).then(() => {
        supabase.from("ads").update({ impressions: undefined } as any).eq("id", ad.id);
      });
    }
  }, [ad.id]);

  const handleClick = async () => {
    await supabase.from("ad_clicks").insert({ ad_id: ad.id, user_id: user?.id || null } as any);
    window.open(ad.target_url, "_blank", "noopener,noreferrer");
  };

  if (variant === "banner") {
    return (
      <div className={cn("relative rounded-xl overflow-hidden cursor-pointer group", className)} onClick={handleClick}>
        <img src={ad.image_url} alt={ad.title} className="w-full h-20 object-cover" />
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
      </div>
    );
  }

  return (
    <div className={cn("border-b border-border p-4", className)}>
      <p className="text-[10px] text-muted-foreground text-center mb-2 tracking-wider uppercase">Sponsored</p>
      <div className="rounded-xl overflow-hidden cursor-pointer group card-hover-lift" onClick={handleClick}>
        <div className="relative aspect-[2/1] bg-muted">
          <img src={ad.image_url} alt={ad.title} className="w-full h-full object-cover" />
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/80 to-transparent p-3">
            <p className="text-sm font-bold text-white">{ad.title}</p>
            {ad.description && <p className="text-[11px] text-white/70 line-clamp-2 mt-0.5">{ad.description}</p>}
          </div>
        </div>
        <div className="flex items-center justify-between bg-card px-3 py-2.5 border border-t-0 border-border rounded-b-xl">
          <span className="text-[10px] text-muted-foreground">Ad • {new URL(ad.target_url).hostname}</span>
          <span className="flex items-center gap-1 px-3 py-1 bg-primary text-primary-foreground text-xs font-bold rounded-full group-hover:scale-105 transition-transform">
            {ad.cta_label || "Learn More"} <ExternalLink className="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>
  );
}
