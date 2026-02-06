import { motion } from "framer-motion";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";

export default function HomePage() {
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free";

  return (
    <AppLayout>
      {/* Breaking News Banner */}
      <div className="breaking-banner overflow-hidden">
        <div className="flex items-center py-2 px-4">
          <LiveBadge variant="breaking" className="mr-3 shrink-0" />
          <div className="ticker-scroll whitespace-nowrap">
            <span className="text-sm">
              BREAKING: Latest updates from across India • Stay informed with MSS Newz • 
              Your trusted source for real-time news coverage • Download the app for instant notifications
            </span>
          </div>
        </div>
      </div>

      {/* News Feed */}
      <NewsFeed showAds={showAds} />
    </AppLayout>
  );
}
