import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { NewsFeed } from "@/components/news/NewsFeed";
import { CategoryTabs, HOME_TABS } from "@/components/news/CategoryTabs";
import { useAuth } from "@/hooks/useAuth";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { MapPin, ChevronDown, Zap, Play, Image, FileText, Heart, Eye, Tv, Film, TrendingUp, ChevronRight } from "lucide-react";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";
import { INDIAN_STATES, DISTRICTS_BY_STATE } from "@/lib/constants";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";

interface ChannelPost {
  id: string;
  channel_id: string;
  post_type: string;
  title: string;
  video_url: string | null;
  image_urls: string[] | null;
  content: string | null;
  thumbnail_url: string | null;
  views: number;
  likes: number;
  created_at: string;
  channel: { full_name: string; username: string; avatar_url: string | null };
}

interface ReelPreview {
  id: string;
  title: string | null;
  thumbnail_url: string | null;
  video_url: string;
  views: number;
  likes: number;
  profiles?: { full_name: string; username: string; avatar_url: string | null };
}

export default function HomePage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const showAds = !profile || profile.role === "free" || !profile.role;
  const [activeTab, setActiveTab] = useState("for_you");

  const [selectedState, setSelectedState] = useState(profile?.state || "");
  const [selectedDistrict, setSelectedDistrict] = useState(profile?.district || "");
  const [districts, setDistricts] = useState<string[]>([]);
  const [locationOpen, setLocationOpen] = useState(false);
  const [channelPosts, setChannelPosts] = useState<ChannelPost[]>([]);
  const [reelPreviews, setReelPreviews] = useState<ReelPreview[]>([]);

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

  useEffect(() => {
    const fetchChannelPosts = async () => {
      const { data } = await supabase
        .from("channel_posts")
        .select(`id, channel_id, post_type, title, video_url, image_urls, content, thumbnail_url, views, likes, created_at,
          channel:profiles!channel_posts_channel_id_fkey(full_name, username, avatar_url)`)
        .eq("status", "approved" as any)
        .order("created_at", { ascending: false })
        .limit(20);
      if (data) {
        const mapped = (data || []).map(item => ({
          ...item,
          channel: Array.isArray(item.channel) ? item.channel[0] : item.channel,
        })) as ChannelPost[];
        for (let i = mapped.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [mapped[i], mapped[j]] = [mapped[j], mapped[i]];
        }
        setChannelPosts(mapped.slice(0, 6));
      }
    };
    fetchChannelPosts();
  }, []);

  // Fetch reels previews
  useEffect(() => {
    const fetchReels = async () => {
      const { data } = await supabase
        .from("reels")
        .select("id, title, thumbnail_url, video_url, views, likes, profiles(full_name, username, avatar_url)")
        .eq("status", "approved")
        .order("created_at", { ascending: false })
        .limit(10) as any;
      if (data) {
        const shuffled = [...data];
        for (let i = shuffled.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        setReelPreviews(shuffled.slice(0, 8));
      }
    };
    fetchReels();
  }, []);

  const categoryFilter = activeTab === "for_you" || activeTab === "new" ? undefined : activeTab;
  const displayLocation = selectedDistrict || selectedState || "All India";

  const formatCount = (count: number) => {
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <AppLayout>
      {/* Breaking News Ticker */}
      <div className="bg-gradient-to-r from-primary via-primary to-primary/90 overflow-hidden relative">
        <div className="flex items-center py-2 px-4 gap-3">
          <LiveBadge variant="breaking" className="shrink-0 z-10" />
          <div className="overflow-hidden flex-1 relative">
            <div className="ticker-scroll flex gap-20 whitespace-nowrap">
              <span className="text-xs text-primary-foreground font-medium flex items-center gap-1.5">
                <Zap className="w-3 h-3" /> BREAKING: Latest updates from across India
              </span>
              <span className="text-xs text-primary-foreground font-medium">
                📰 Stay informed with MSS Newz — Your trusted news source
              </span>
              <span className="text-xs text-primary-foreground font-medium">
                🔴 Real-time coverage • Download the app now
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Location Selector */}
      <Sheet open={locationOpen} onOpenChange={setLocationOpen}>
        <SheetTrigger asChild>
          <button className="flex items-center gap-2 px-4 py-2.5 glass-card w-full text-left hover:bg-secondary/50 transition-all duration-200 border-0 border-b border-border">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="text-sm text-foreground font-medium flex-1">{displayLocation}</span>
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          </button>
        </SheetTrigger>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader>
            <SheetTitle className="font-bold text-lg">📍 Change Location</SheetTitle>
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
              <Button variant="outline" className="flex-1 h-11 rounded-lg" onClick={() => { setSelectedState(""); setSelectedDistrict(""); setLocationOpen(false); }}>
                Reset
              </Button>
              <Button className="flex-1 h-11 rounded-lg" onClick={() => setLocationOpen(false)}>
                Apply
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* YouTube-style Category Chips */}
      <div className="sticky top-[52px] z-30 glass-header">
        <CategoryTabs
          tabs={HOME_TABS}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>

      {/* Reels Preview Shelf */}
      {activeTab === "for_you" && reelPreviews.length > 0 && (
        <div className="px-4 pt-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Film className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">Reels</h3>
            </div>
            <button onClick={() => navigate("/reels")} className="text-xs text-primary font-medium hover:underline flex items-center gap-0.5">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-hide">
            {reelPreviews.map((reel, i) => (
              <motion.div
                key={reel.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
                className="min-w-[110px] max-w-[110px] shrink-0 cursor-pointer group"
                onClick={() => navigate("/reels")}
              >
                <div className="aspect-[9/16] bg-muted rounded-xl overflow-hidden relative">
                  {reel.thumbnail_url ? (
                    <img src={reel.thumbnail_url} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <video src={reel.video_url} className="w-full h-full object-cover" preload="metadata" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-1.5 left-1.5 right-1.5">
                    <p className="text-[9px] text-white font-medium line-clamp-2 leading-tight">{reel.title || "Reel"}</p>
                    <p className="text-[8px] text-white/60 mt-0.5">{formatCount(reel.views)} views</p>
                  </div>
                  <div className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-primary/90 flex items-center justify-center">
                    <Play className="w-2.5 h-2.5 text-white" fill="white" />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Ad between sections */}
      {showAds && <FeedAdBanner placement="feed" variant="banner" className="mx-4 my-2" />}

      {/* Channel Posts Shelf */}
      {activeTab === "for_you" && channelPosts.length > 0 && (
        <div className="px-4 pt-4 pb-2 border-b border-border">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Tv className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-bold text-foreground">From Channels</h3>
            </div>
            <button onClick={() => navigate("/channels")} className="text-xs text-primary font-medium hover:underline flex items-center gap-0.5">
              View all <ChevronRight className="w-3 h-3" />
            </button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-hide">
            {channelPosts.map((post, i) => (
              <motion.div
                key={post.id}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05, duration: 0.3 }}
                className="min-w-[220px] max-w-[220px] shrink-0 cursor-pointer group"
                onClick={() => navigate(`/channel-post/${post.id}`)}
              >
                <div className="aspect-video bg-muted rounded-xl overflow-hidden relative card-hover-lift">
                  {post.thumbnail_url ? (
                    <img src={post.thumbnail_url} alt="" className="w-full h-full object-cover" />
                  ) : post.post_type === "video" && post.video_url ? (
                    <video src={post.video_url} className="w-full h-full object-cover" preload="metadata" />
                  ) : post.post_type === "image" && post.image_urls?.[0] ? (
                    <img src={post.image_urls[0]} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-secondary">
                      <FileText className="w-6 h-6 text-muted-foreground" />
                    </div>
                  )}
                  {post.post_type === "video" && (
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20">
                      <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center">
                        <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-1 right-1 bg-black/80 text-white text-[10px] px-1.5 py-0.5 rounded">
                    {formatCount(post.views)} views
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  <Avatar className="w-7 h-7 shrink-0">
                    <AvatarImage src={post.channel.avatar_url || ""} />
                    <AvatarFallback className="text-[9px] bg-primary text-primary-foreground font-bold">{post.channel.full_name[0]}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="text-xs font-medium line-clamp-2 leading-snug">{post.title}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{post.channel.full_name}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Ad before news feed */}
      {showAds && <FeedAdBanner placement="feed" variant="banner" className="mx-4 my-2" />}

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
