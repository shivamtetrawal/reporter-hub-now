import { useState, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Flame, TrendingUp, MapPin, ChevronDown } from "lucide-react";
import { INDIAN_STATES, DISTRICTS_BY_STATE } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free";
  const [activeTab, setActiveTab] = useState("for_you");

  // Location selector state
  const [selectedState, setSelectedState] = useState(profile?.state || "");
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || "");
  const [districts, setDistricts] = useState<string[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);

  // Sync profile location on load
  useEffect(() => {
    if (profile?.state && !selectedState) setSelectedState(profile.state);
    if (profile?.district && !selectedDistrict) setSelectedDistrict(profile.district);
  }, [profile]);

  // Load districts when state changes
  useEffect(() => {
    if (!selectedState) { setDistricts([]); return; }
    
    const loadDistricts = async () => {
      try {
        const res = await fetch("/india-states-and-districts.json", { cache: "force-cache" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        const normalizeStateName = (s: string) => s.replace(/\(UT\)|\(NCT\)/gi, "").replace(/\s+/g, " ").trim();
        const byState = new Map<string, string[]>();
        for (const item of data.states) {
          byState.set(normalizeStateName(item.state), item.districts);
        }
        setDistricts(byState.get(normalizeStateName(selectedState)) || DISTRICTS_BY_STATE[selectedState] || []);
      } catch {
        setDistricts(DISTRICTS_BY_STATE[selectedState] || []);
      }
    };
    loadDistricts();
  }, [selectedState]);

  const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;
  const displayLocation = selectedDistrict || selectedState || "All India";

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

      {/* Location Selector */}
      <Sheet open={locationOpen} onOpenChange={setLocationOpen}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-1.5 px-4 py-2 bg-muted/50 border-b border-border w-full text-left hover:bg-muted/80 transition-colors">
            <MapPin className="w-3.5 h-3.5 text-primary" />
            <span className="text-[12px] text-foreground font-medium flex-1">{displayLocation}</span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader>
            <SheetTitle className="font-headline text-xl">Change Location</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">State</label>
              <Select value={selectedState} onValueChange={(v) => { setSelectedState(v); setSelectedDistrict(""); }}>
                <SelectTrigger><SelectValue placeholder="Select state" /></SelectTrigger>
                <SelectContent className="max-h-60">
                  {INDIAN_STATES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block">District / City</label>
              <Select value={selectedDistrict || "all"} onValueChange={(v) => setSelectedDistrict(v === "all" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="All districts" /></SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="all">All Districts</SelectItem>
                  {districts.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setSelectedState(""); setSelectedDistrict(""); setLocationOpen(false); }}>
                Reset
              </Button>
              <Button className="flex-1" onClick={() => setLocationOpen(false)}>
                Apply
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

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

      {/* News Feed - filtered by selected location */}
      <NewsFeed
        showAds={showAds}
        category={categoryFilter}
        state={selectedState || undefined}
        district={selectedDistrict || undefined}
        districtOnly={!!selectedDistrict}
      />
    </AppLayout>
  );
}
