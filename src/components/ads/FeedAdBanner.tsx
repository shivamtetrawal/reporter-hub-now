import { useAds } from "@/hooks/useAds";
import { AdCard } from "./AdCard";

interface FeedAdBannerProps {
  placement?: string;
  variant?: "feed" | "banner" | "compact";
  className?: string;
}

export function FeedAdBanner({ placement = "feed", variant = "banner", className }: FeedAdBannerProps) {
  const { ads, shouldShowAds } = useAds(placement);

  if (!shouldShowAds || ads.length === 0) return null;

  const ad = ads[Math.floor(Math.random() * ads.length)];
  return <AdCard ad={ad} variant={variant} className={className} />;
}
