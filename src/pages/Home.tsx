import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { Flame, TrendingUp, MapPin, ChevronDown, Zap, Play, Image, FileText, Heart, Eye, Tv } from "lucide-react";
import { INDIAN_STATES, DISTRICTS_BY_STATE } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";

interface ChannelPost {
  id: string;
  channel_id: string;
  post_type: string;
  title: string;
  video_url: string | null;
  image_urls: string[] | null;
  content: string | null;
  views: number;
  likes: number;
  created_at: string;
  channel: { full_name: string; username: string; avatar_url: string | null };
}

export default function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free";
  const [activeTab, setActiveTab] = useState("for_you");

  const [selectedState, setSelectedState] = useState(profile?.state || "");
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || "");
  const [districts, setDistricts] = useState<string[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);
  const [channelPosts, setChannelPosts] = useState<ChannelPost[]>([]);

  useEffect(() => {
    if (profile?.state && !selectedState) setSelectedState(profile.state);
    if (profile?.district && !selectedDistrict) setSelectedDistrict(profile.district);
  }, [profile]);

  useEffect(() => {
    if (!selectedState) { setDistricts([]); return; }
    const loadDistricts = async () => {
      try {
        const res = await fetch("/india-states-and-districts.json", { cache: "force-cache" });
        if (!res.ok) throw new Error();
        const data = await res.json();
        const normalizeStateName = (s: string) => s.replace(/\(UT\)|\(NCT\)/gi, "").replace(/\s+/g, " ").trim();
        const byState = new Map<string, string[]>();
        for (const item of data.states) byState.set(normalizeStateName(item.state), item.districts);
        setDistricts(byState.get(normalizeStateName(selectedState)) || DISTRICTS_BY_STATE[selectedState] || []);
      } catch {
        setDistricts(DISTRICTS_BY_STATE[selectedState] || []);
      }
    };
    loadDistricts();
  }, [selectedState]);

  // Fetch latest channel posts for home feed
  useEffect(() => {
    const fetchChannelPosts = async () => {
      const { data } = await supabase
        .from("channel_posts")
        .select(`id, channel_id, post_type, title, video_url, image_urls, content, views, likes, created_at,
          channel:profiles!channel_posts_channel_id_fkey(full_name, username, avatar_url)`)
        .eq("status", "approved" as any)
        .order("created_at", { ascending: false })
        .limit(5);
      if (data) {
        setChannelPosts((data || []).map(item => ({
          ...item,
          channel: Array.isArray(item.channel) ? item.channel[0] : item.channel,
        })) as ChannelPost[]);
      }
    };
    fetchChannelPosts();
  }, []);

  const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;
  const displayLocation = selectedDistrict || selectedState || "All India";

  const postTypeIcon = (type: string) => {
    if (type === "video") return <Play className="w-3 h-3" />;
    if (type === "image") return <Image className="w-3 h-3" />;
    return <FileText className="w-3 h-3" />;
  };

  return (
    <AppLayout>
      {/* Breaking News Ticker */}
      <div className="breaking-banner overflow-hidden relative">
        <div className="flex items-center py-2.5 px-4 gap-3">
          <LiveBadge variant="breaking" className="shrink-0 z-10" />
          <div className="overflow-hidden flex-1 relative">
            <div className="ticker-scroll flex gap-20 whitespace-nowrap">
              <span className="text-[11px] tracking-[0.15em] font-semibold uppercase flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> BREAKING: Latest updates from across India
              </span>
              <span className="text-[11px] tracking-[0.15em] font-semibold uppercase">
                📰 Stay informed with MSS Newz — Your trusted news source
              </span>
              <span className="text-[11px] tracking-[0.15em] font-semibold uppercase">
                🔴 Real-time coverage • Download the app now
              </span>
            </div>
          </div>
        </div>
        <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-[hsl(var(--primary))] to-transparent z-[5] pointer-events-none" />
        <div className="absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-[hsl(var(--primary))] to-transparent z-[5] pointer-events-none" />
      </div>

      {/* Location Selector */}
      <Sheet open={locationOpen} onOpenChange={setLocationOpen}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-2 px-4 py-2.5 bg-card border-b border-border w-full text-left hover:bg-muted/50 transition-colors group">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary/15 transition-colors">
              <MapPin className="w-3.5 h-3.5 text-primary" />
            </div>
            <span className="text-[13px] text-foreground font-medium flex-1">{displayLocation}</span>
            <ChevronDown className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-3xl">
          <SheetHeader>
            <SheetTitle className="font-headline text-2xl">📍 Change Location</SheetTitle>
          </SheetHeader>
          <div className="space-y-4 py-4">
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block font-medium">State</label>
              <Select value={selectedState} onValueChange={(v) => { setSelectedState(v); setSelectedDistrict(""); }}>
                <SelectTrigger className="h-11"><SelectValue placeholder="Select state" /></SelectTrigger>
                <SelectContent className="max-h-60">
                  {INDIAN_STATES.map((s) => (
                    <SelectItem key={s} value={s}>{s}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1.5 block font-medium">District / City</label>
              <Select value={selectedDistrict || "all"} onValueChange={(v) => setSelectedDistrict(v === "all" ? "" : v)}>
                <SelectTrigger className="h-11"><SelectValue placeholder="All districts" /></SelectTrigger>
                <SelectContent className="max-h-60">
                  <SelectItem value="all">All Districts</SelectItem>
                  {districts.map((d) => (
                    <SelectItem key={d} value={d}>{d}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1 h-11 rounded-xl" onClick={() => { setSelectedState(""); setSelectedDistrict(""); setLocationOpen(false); }}>
                Reset
              </Button>
              <Button className="flex-1 h-11 rounded-xl shadow-glow/20" onClick={() => setLocationOpen(false)}>
                Apply
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Category Tabs */}
      <div className="sticky top-[52px] z-30 bg-card/95 backdrop-blur-xl border-b border-border/60">
        <CategoryTabs
          tabs={HOME_TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      {/* Section Header for desktop */}
      <div className="hidden md:flex items-center gap-2.5 px-6 pt-5 pb-2">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          {activeTab === "for_you" ? <Flame className="w-4 h-4 text-primary" /> : <TrendingUp className="w-4 h-4 text-primary" />}
        </div>
        <h2 className="font-headline text-xl text-foreground">
          {activeTab === "for_you" ? "Trending For You" : activeTab === "new" ? "Latest News" : HOME_TABS.find(t => t.value === activeTab)?.label || "News"}
        </h2>
      </div>

      {/* Channel Posts Section (shown in for_you tab) */}
      {activeTab === "for_you" && channelPosts.length > 0 && (
        <div className="px-4 pt-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-primary" />
              <h3 className="font-headline text-base text-foreground">From Channels</h3>
            </div>
            <button onClick={() => navigate("/channels")} className="text-xs text-primary font-medium">See All →</button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-hide">
            {channelPosts.map(post => (
              <Card key={post.id} className="min-w-[240px] max-w-[240px] shrink-0 overflow-hidden cursor-pointer" onClick={() => navigate(`/channel/${post.channel.username}`)}>
                {post.post_type === "video" && post.video_url && (
                  <div className="aspect-video bg-black relative">
                    <video src={post.video_url} className="w-full h-full object-cover" preload="metadata" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-primary/90 flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 text-primary-foreground ml-0.5" />
                      </div>
                    </div>
                  </div>
                )}
                {post.post_type === "image" && post.image_urls?.[0] && (
                  <div className="aspect-video bg-muted">
                    <img src={post.image_urls[0]} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
                {post.post_type === "text" && (
                  <div className="aspect-video bg-gradient-to-br from-primary/10 to-accent/10 flex items-center justify-center p-4">
                    <p className="text-xs text-center line-clamp-4">{post.content}</p>
                  </div>
                )}
                <CardContent className="p-3">
                  <p className="text-xs font-medium line-clamp-2 mb-1.5">{post.title}</p>
                  <div className="flex items-center gap-2">
                    <Avatar className="w-5 h-5">
                      <AvatarImage src={post.channel.avatar_url || ""} />
                      <AvatarFallback className="text-[8px] bg-primary/10">{post.channel.full_name[0]}</AvatarFallback>
                    </Avatar>
                    <span className="text-[10px] text-muted-foreground truncate">{post.channel.full_name}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-1.5 text-[10px] text-muted-foreground">
                    <span className="flex items-center gap-0.5"><Eye className="w-2.5 h-2.5" /> {post.views}</span>
                    <span className="flex items-center gap-0.5"><Heart className="w-2.5 h-2.5" /> {post.likes}</span>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* News Feed */}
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
