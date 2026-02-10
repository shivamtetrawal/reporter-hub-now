import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X, ChevronRight } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { CategoryTabs, STATE_TABS } from "@/components/news/CategoryTabs";
import { NewsFeed } from "@/components/news/NewsFeed";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { CategoryBadge } from "@/components/ui/CategoryBadge";

export default function ExplorePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeState, setActiveState] = useState("all");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const stateFilter = activeState === "all" ? undefined : activeState;
  const categoryFilter = activeCategory === "all" || !activeCategory ? undefined : activeCategory;

  const selectedCategoryLabel = NEWS_CATEGORIES.find(c => c.value === categoryFilter)?.label || "News";

  return (
    <AppLayout headerTitle="Explore" showSearch={false}>
      {/* Search */}
      <div className="px-4 py-3 bg-card border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search news, reporters..."
            className="pl-10 bg-muted border-0 h-9"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* State Tabs */}
      <div className="bg-card border-b border-border">
        <CategoryTabs
          tabs={STATE_TABS}
          activeTab={activeState}
          onTabChange={setActiveState}
          variant="secondary"
        />
      </div>

      {/* Content */}
      <div className="py-3">
        {categoryFilter ? (
          /* Full category detail view */
          <div className="px-4">
            <div className="flex items-center gap-2 mb-4">
              <button onClick={() => setActiveCategory(null)} className="text-sm text-primary hover:underline">← Back</button>
              <h2 className="font-headline text-2xl text-foreground">{selectedCategoryLabel}</h2>
            </div>
            <NewsFeed category={categoryFilter} state={stateFilter} variant="feed" />
          </div>
        ) : (
          /* Category sections with horizontal scroll */
          <div className="space-y-6">
            {NEWS_CATEGORIES.slice(0, 8).map(cat => (
              <ExploreSection
                key={cat.value}
                category={cat.value}
                label={cat.label}
                stateFilter={stateFilter}
                onViewMore={() => setActiveCategory(cat.value)}
              />
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function ExploreSection({
  category, label, stateFilter, onViewMore
}: {
  category: string; label: string; stateFilter?: string; onViewMore: () => void;
}) {
  return (
    <div>
      <div className="flex items-center justify-between px-4 mb-2.5">
        <h2 className="font-headline text-xl text-foreground tracking-wide">{label}</h2>
        <button onClick={onViewMore} className="flex items-center gap-0.5 text-primary text-[13px] font-semibold hover:underline">
          View More <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      {/* Horizontal scrolling grid: 2 rows of cards */}
      <div className="overflow-x-auto scrollbar-hide px-4">
        <div className="grid grid-rows-2 grid-flow-col auto-cols-[260px] md:auto-cols-[280px] gap-2.5 pb-2">
          <NewsFeed category={category} state={stateFilter} variant="compact" limit={8} layout="horizontal" />
        </div>
      </div>
    </div>
  );
}
