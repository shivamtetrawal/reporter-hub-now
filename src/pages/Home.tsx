import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Flame, TrendingUp, MapPin } from "lucide-react";

export default function HomePage() {
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free";
  const [activeTab, setActiveTab] = useState("for_you");

  const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;

  // All users see their district news on home page
  const userDistrict = profile?.district || undefined;
  const userState = profile?.state || undefined;

  return (
    <AppLayout>
      {/* Breaking News Ticker */}
      <div className="breaking-banner overflow-hidden relative">
        <div className="flex items-center py-2 px-4 gap-3">
          <LiveBadge variant="breaking" className="shrink-0 z-10" />
          <div className="overflow-hidden flex-1 relative">
            <div className="ticker-scroll flex gap-16 whitespace-nowrap">
              <span className="text-[11px] tracking-widest font-semibold uppercase">
                ⚡ BREAKING: Latest updates from across India
              </span>
              <span className="text-[11px] tracking-widest font-semibold uppercase">
                📰 Stay informed with MSS Newz — Your trusted news source
              </span>
              <span className="text-[11px] tracking-widest font-semibold uppercase">
                🔴 Real-time coverage • Download the app now
              </span>
            </div>
          </div>
        </div>
        <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[hsl(var(--primary))] to-transparent z-[5] pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[hsl(var(--primary))] to-transparent z-[5] pointer-events-none" />
      </div>

      {/* District Info */}
      {userDistrict && (
        <div className="flex items-center gap-1.5 px-4 py-1.5 bg-muted/50 border-b border-border">
          <MapPin className="w-3 h-3 text-primary" />
          <span className="text-[11px] text-muted-foreground">
            Showing news from <span className="font-semibold text-foreground">{userDistrict}</span>{userState ? `, ${userState}` : ""}
          </span>
        </div>
      )}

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

      {/* News Feed - filtered by user's district */}
      <NewsFeed
        showAds={showAds}
        category={categoryFilter}
        district={userDistrict}
        districtOnly={!!userDistrict}
      />
    </AppLayout>
  );
}
