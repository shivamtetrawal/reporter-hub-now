import { useState } from "react";
import { Search, X } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { CategoryTabs, STATE_TABS } from "@/components/news/CategoryTabs";
import { NewsSection } from "@/components/news/NewsSection";
import { NewsFeed } from "@/components/news/NewsFeed";
import { NEWS_CATEGORIES } from "@/lib/constants";

export default function ExplorePage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeState, setActiveState] = useState("all");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const categoryTabs = [
    { value: "all", label: "All" },
    ...NEWS_CATEGORIES.map(c => ({ value: c.value, label: c.label })),
  ];

  const stateFilter = activeState === "all" ? undefined : activeState;
  const categoryFilter = activeCategory === "all" || !activeCategory ? undefined : activeCategory;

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

      {/* Category Chips */}
      <div className="bg-card border-b border-border">
        <CategoryTabs
          tabs={categoryTabs}
          activeTab={activeCategory || "all"}
          onTabChange={(v) => setActiveCategory(v === "all" ? null : v)}
        />
      </div>

      {/* Content Sections */}
      <div className="py-4">
        {categoryFilter ? (
          <NewsSection title={NEWS_CATEGORIES.find(c => c.value === categoryFilter)?.label || "News"}>
            <NewsFeed category={categoryFilter} state={stateFilter} variant="grid" />
          </NewsSection>
        ) : (
          <>
            <NewsSection title="National" onViewMore={() => setActiveCategory("national")}>
              <NewsFeed category="national" state={stateFilter} variant="grid" limit={5} />
            </NewsSection>

            <NewsSection title="Viral" onViewMore={() => setActiveCategory("entertainment")}>
              <NewsFeed category="entertainment" state={stateFilter} variant="grid" limit={5} />
            </NewsSection>

            <NewsSection title="Sports" onViewMore={() => setActiveCategory("sports")}>
              <NewsFeed category="sports" state={stateFilter} variant="grid" limit={5} />
            </NewsSection>

            <NewsSection title="Crime" onViewMore={() => setActiveCategory("crime")}>
              <NewsFeed category="crime" state={stateFilter} variant="grid" limit={5} />
            </NewsSection>
          </>
        )}
      </div>
    </AppLayout>
  );
}
