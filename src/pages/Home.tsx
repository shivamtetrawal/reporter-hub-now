import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Flame, TrendingUp } from "lucide-react";

export default function HomePage() {
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free";
  const [activeTab, setActiveTab] = useState("for_you");

  const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;

  return (
    <AppLayout>
      {/* Breaking News Ticker */}
      <div className="breaking-banner overflow-hidden">
        <div className="flex items-center py-1.5 px-4">
          <LiveBadge variant="breaking" className="mr-3 shrink-0" />
          <div className="ticker-scroll whitespace-nowrap">
            <span className="text-xs tracking-wide">
              BREAKING: Latest updates from across India • Stay informed with MSS Newz •
              Your trusted source for real-time news coverage
            </span>
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="sticky top-[52px] z-30 bg-card/95 backdrop-blur-sm border-b border-border">
        <CategoryTabs
          tabs={HOME_TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      {/* Section Header for desktop */}
      <div className="hidden md:flex items-center gap-2 px-6 pt-4 pb-1">
        <div className="flex items-center gap-1.5 text-primary">
          {activeTab === "for_you" ? <Flame className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
        </div>
        <h2 className="font-headline text-lg text-foreground">
          {activeTab === "for_you" ? "Trending For You" : activeTab === "new" ? "Latest News" : HOME_TABS.find(t => t.value === activeTab)?.label || "News"}
        </h2>
      </div>

      {/* News Feed */}
      <NewsFeed
        showAds={showAds}
        category={categoryFilter}
      />
    </AppLayout>
  );
}
