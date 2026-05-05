import { useState } from "react";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";
import { useNavigate } from "react-router-dom";
import { Search, X, ChevronRight, Filter, Users, Sparkles, ArrowDownWideNarrow } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { Input } from "@/components/ui/input";
import { CategoryTabs, STATE_TABS } from "@/components/news/CategoryTabs";
import { NewsFeed } from "@/components/news/NewsFeed";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { supabase } from "@/integrations/supabase/client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface SearchResult {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  role: string;
}

export default function ExplorePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeState, setActiveState] = useState("all");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [showAllCategories, setShowAllCategories] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "most_liked">("newest");
  const [city, setCity] = useState("");

  const stateFilter = activeState === "all" ? undefined : activeState;
  const categoryFilter = activeCategory === "all" || !activeCategory ? undefined : activeCategory;
  const selectedCategoryLabel = NEWS_CATEGORIES.find(c => c.value === categoryFilter)?.label || "News";

  const handleSearch = async (query: string) => {
    setSearchQuery(query);
    if (query.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, username, avatar_url, role")
        .or(`full_name.ilike.%${query}%,username.ilike.%${query}%`)
        .limit(10);
      setSearchResults(data || []);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const matchedCategories = searchQuery.length >= 2
    ? NEWS_CATEGORIES.filter(c => c.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : [];

  const displayCategories = showAllCategories ? NEWS_CATEGORIES : NEWS_CATEGORIES.slice(0, 8);

  return (
    <AppLayout headerTitle="Explore" showSearch={false}>
      {/* Search */}
      <div className="px-4 py-3 glass-header border-b-0">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search news, reporters, categories..."
            className="pl-11 bg-muted/60 border-0 h-10 rounded-xl text-sm focus:bg-muted"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
          />
          {searchQuery && (
            <button onClick={() => { setSearchQuery(""); setSearchResults([]); }} className="absolute right-3 top-1/2 -translate-y-1/2 interactive">
              <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Search Results */}
      <AnimatePresence>
        {searchQuery.length >= 2 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-card border-b border-border/50 overflow-hidden"
          >
            {matchedCategories.length > 0 && (
              <div className="px-4 py-3.5 border-b border-border/30">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2.5 font-semibold">Categories</p>
                <div className="flex flex-wrap gap-2">
                  {matchedCategories.map(cat => (
                    <button
                      key={cat.value}
                      onClick={() => { setActiveCategory(cat.value); setSearchQuery(""); setSearchResults([]); }}
                      className="px-3.5 py-1.5 rounded-full bg-muted/80 text-xs font-medium text-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200 interactive"
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.length > 0 && (
              <div className="px-4 py-3.5">
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-2.5 flex items-center gap-1.5 font-semibold">
                  <Users className="w-3 h-3" /> Reporters
                </p>
                <div className="space-y-1">
                  {searchResults.map(r => (
                    <button
                      key={r.id}
                      onClick={() => navigate(`/profile/${r.username}`)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-muted/50 transition-colors interactive"
                    >
                      <Avatar className="w-10 h-10 border border-border/60">
                        <AvatarImage src={r.avatar_url || undefined} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">{r.full_name.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div className="text-left flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{r.full_name}</p>
                        <p className="text-xs text-muted-foreground">@{r.username} • {r.role}</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground/50" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {searchResults.length === 0 && matchedCategories.length === 0 && !searching && (
              <div className="px-4 py-8 text-center">
                <p className="text-sm text-muted-foreground">No results for "{searchQuery}"</p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Category Filter Chips */}
      {searchQuery.length < 2 && !categoryFilter && (
        <div className="px-4 py-4 bg-card border-b border-border/50">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            <p className="text-[11px] text-foreground uppercase tracking-wider font-bold">Categories</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {displayCategories.map(cat => (
              <motion.button
                key={cat.value}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setActiveCategory(cat.value)}
                className="px-3.5 py-2 rounded-xl bg-muted/60 text-[12px] font-medium text-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200 border border-transparent hover:border-primary/20 hover:shadow-sm"
              >
                {cat.label}
              </motion.button>
            ))}
            {!showAllCategories && NEWS_CATEGORIES.length > 8 && (
              <button
                onClick={() => setShowAllCategories(true)}
                className="px-3.5 py-2 rounded-xl bg-primary/10 text-[12px] font-semibold text-primary hover:bg-primary/15 transition-colors"
              >
                +{NEWS_CATEGORIES.length - 8} more
              </button>
            )}
            {showAllCategories && (
              <button
                onClick={() => setShowAllCategories(false)}
                className="px-3.5 py-2 rounded-xl bg-muted text-[12px] font-medium text-muted-foreground hover:bg-muted/80 transition-colors"
              >
                Show less
              </button>
            )}
          </div>
        </div>
      )}

      {/* State Tabs */}
      <FeedAdBanner placement="explore" variant="banner" className="mx-4 my-2" />
      <div className="bg-card border-b border-border/50">
        <CategoryTabs
          tabs={STATE_TABS}
          activeTab={activeState}
          onTabChange={setActiveState}
          variant="secondary"
        />
      </div>

      {/* Advanced filters */}
      <div className="px-4 py-3 flex flex-wrap items-center gap-2 bg-card border-b border-border/50">
        <div className="relative flex-1 min-w-[160px]">
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Filter by city..." className="h-9 text-sm" />
        </div>
        <Select value={sortBy} onValueChange={(v) => setSortBy(v as any)}>
          <SelectTrigger className="h-9 w-[160px] text-sm"><ArrowDownWideNarrow className="w-3.5 h-3.5 mr-1" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest</SelectItem>
            <SelectItem value="most_liked">Most liked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Content */}
      <div className="py-3">
        {categoryFilter ? (
          <div className="px-4">
            <div className="flex items-center gap-3 mb-4">
              <button onClick={() => setActiveCategory(null)} className="text-sm text-primary hover:underline font-medium">← Back</button>
              <h2 className="font-headline text-2xl text-foreground">{selectedCategoryLabel}</h2>
            </div>
            <NewsFeed category={categoryFilter} state={stateFilter} city={city || undefined} sortBy={sortBy} variant="feed" />
          </div>
        ) : searchQuery.length < 2 ? (
          <div className="space-y-8">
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
        ) : (
          <div className="px-4">
            <h2 className="font-headline text-lg text-foreground mb-3">News results</h2>
            <NewsFeed state={stateFilter} city={city || undefined} sortBy={sortBy} variant="feed" />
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
      <div className="flex items-center justify-between px-4 mb-3">
        <h2 className="font-headline text-xl text-foreground tracking-wide">{label}</h2>
        <button onClick={onViewMore} className="flex items-center gap-0.5 text-primary text-[13px] font-semibold hover:underline interactive">
          View More <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-x-auto scrollbar-hide px-4">
        <div className="grid grid-rows-2 grid-flow-col auto-cols-[260px] md:auto-cols-[280px] gap-3 pb-2">
          <NewsFeed category={category} state={stateFilter} variant="compact" limit={8} layout="horizontal" />
        </div>
      </div>
    </div>
  );
}
