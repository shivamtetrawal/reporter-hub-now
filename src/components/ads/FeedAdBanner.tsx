import { useState } from "react";
import { useAds } from "@/hooks/useAds";
import { AdCard } from "./AdCard";

interface FeedAdBannerProps {
  placement?: string;
  variant?: "feed" | "banner" | "compact" | "full_page" | "portrait" | "landscape";
  className?: string;
}

export function FeedAdBanner({ placement = "feed", variant = "banner", className }: FeedAdBannerProps) {
  const { ads, shouldShowAds } = useAds(placement);
  const [dismissed, setDismissed] = useState(false);

  if (!shouldShowAds || ads.length === 0 || dismissed) return null;

  const ad = ads[Math.floor(Math.random() * ads.length)];
  const displayVariant = (ad as any).ad_format === "portrait" ? "feed" 
    : (ad as any).ad_format === "full_page" ? "feed" 
    : variant;

  return <AdCard ad={ad} variant={displayVariant} className={className} onClose={() => setDismissed(true)} showClose />;
}
