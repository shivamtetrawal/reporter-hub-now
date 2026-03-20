import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Search, Play, Image, FileText, Heart, Eye, Users, Loader2, Tv, TrendingUp, Bell } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface ChannelProfile {
  id: string; full_name: string; username: string; avatar_url: string | null; subscriber_count?: number;
}
interface ChannelPost {
  id: string; channel_id: string; post_type: string; title: string; description: string | null;
  video_url: string | null; image_urls: string[] | null; content: string | null; thumbnail_url: string | null;
  views: number; likes: number; created_at: string;
  channel: { id: string; full_name: string; username: string; avatar_url: string | null };
}

// Video thumbnail with hover-to-play
function VideoThumbnail({ src, className }: { src: string; className?: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  return (
    <div
      className={cn("relative overflow-hidden bg-black", className)}
      onMouseEnter={() => { videoRef.current?.play(); setPlaying(true); }}
      onMouseLeave={() => { videoRef.current?.pause(); if (videoRef.current) videoRef.current.currentTime = 0; setPlaying(false); }}
    >
      <video ref={videoRef} src={src} className="w-full h-full object-cover" preload="metadata" muted loop playsInline />
      {!playing && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="w-12 h-12 rounded-full bg-[hsl(var(--yt-red))]/90 flex items-center justify-center shadow-lg">
            <Play className="w-5 h-5 text-white ml-0.5" fill="white" />
          </div>
        </div>
      )}
    </div>
  );
}

export default function ChannelsPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [channels, setChannels] = useState<ChannelProfile[]>([]);
  const [posts, setPosts] = useState<ChannelPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [subscribedChannels, setSubscribedChannels] = useState<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<"feed" | "channels">("feed");

  const fetchChannels = useCallback(async () => {
    const { data } = await supabase.from("profiles").select("id, full_name, username, avatar_url").eq("role", "channel" as any).order("created_at", { ascending: false });
    if (data) {
      const channelIds = data.map(c => c.id);
      const { data: subs } = await supabase.from("channel_subscriptions").select("channel_id").in("channel_id", channelIds);
      const countMap = new Map<string, number>();
      (subs || []).forEach(s => countMap.set(s.channel_id, (countMap.get(s.channel_id) || 0) + 1));
      setChannels(data.map(c => ({ ...c, subscriber_count: countMap.get(c.id) || 0 })));
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("channel_posts").select(`id, channel_id, post_type, title, description, video_url, image_urls, content, thumbnail_url, views, likes, created_at, channel:profiles!channel_posts_channel_id_fkey(id, full_name, username, avatar_url)`).eq("status", "approved" as any).order("created_at", { ascending: false }).limit(50);
    setPosts((data || []).map(item => ({ ...item, channel: Array.isArray(item.channel) ? item.channel[0] : item.channel })) as ChannelPost[]);
    setLoading(false);
  }, []);

  const fetchSubscriptions = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("channel_subscriptions").select("channel_id").eq("subscriber_id", user.id);
    if (data) setSubscribedChannels(new Set(data.map(s => s.channel_id)));
  }, [user]);

  useEffect(() => { fetchChannels(); fetchPosts(); fetchSubscriptions(); }, [fetchChannels, fetchPosts, fetchSubscriptions]);

  const toggleSubscribe = async (channelId: string) => {
    if (!user) { toast.error("Please sign in"); return; }
    if (subscribedChannels.has(channelId)) {
      await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", channelId);
      setSubscribedChannels(prev => { const n = new Set(prev); n.delete(channelId); return n; });
      setChannels(prev => prev.map(c => c.id === channelId ? { ...c, subscriber_count: Math.max(0, (c.subscriber_count || 1) - 1) } : c));
    } else {
      await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: channelId });
      setSubscribedChannels(prev => new Set(prev).add(channelId));
      setChannels(prev => prev.map(c => c.id === channelId ? { ...c, subscriber_count: (c.subscriber_count || 0) + 1 } : c));
    }
  };

  const filteredChannels = channels.filter(c => c.full_name.toLowerCase().includes(search.toLowerCase()) || c.username.toLowerCase().includes(search.toLowerCase()));
  const formatCount = (count: number) => { if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`; if (count >= 1000) return `${(count / 1000).toFixed(1)}K`; return count.toString(); };

  return (
    <AppLayout headerTitle="Channels">
      {/* YouTube-style Tabs */}
      <div className="flex border-b border-border sticky top-[52px] z-30 bg-background/95 backdrop-blur-xl">
        {[
          { key: "feed", label: "Latest", icon: TrendingUp },
          { key: "channels", label: "Channels", icon: Tv },
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key as any)}
            className={cn("flex-1 py-3 text-sm font-medium capitalize transition-colors relative flex items-center justify-center gap-2", activeTab === tab.key ? "text-foreground" : "text-muted-foreground")}>
            <tab.icon className="w-4 h-4" /> {tab.label}
            {activeTab === tab.key && <motion.div layoutId="ch-tab-indicator" className="absolute bottom-0 left-0 right-0 h-0.5 bg-foreground rounded-t-full" />}
          </button>
        ))}
      </div>

      {/* === CHANNELS TAB === */}
      {activeTab === "channels" && (
        <div className="p-4 space-y-4 max-w-5xl mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search channels..." className="pl-10 h-11 rounded-full bg-muted border-0 focus-visible:ring-1" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {filteredChannels.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20"><Tv className="w-16 h-16 text-muted-foreground mb-3" /><p className="text-muted-foreground text-sm">No channels found</p></div>
          ) : (
            <div className="space-y-3">
              {filteredChannels.map((channel, i) => (
                <motion.div key={channel.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                  <div className="flex items-center gap-4 p-3 rounded-xl hover:bg-muted/50 transition-colors group">
                    <Avatar className="w-14 h-14 cursor-pointer ring-2 ring-transparent group-hover:ring-primary/20 transition-all" onClick={() => navigate(`/channel/${channel.username}`)}>
                      <AvatarImage src={channel.avatar_url || ""} />
                      <AvatarFallback className="bg-muted text-lg font-bold">{channel.full_name[0]}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0 cursor-pointer" onClick={() => navigate(`/channel/${channel.username}`)}>
                      <h3 className="font-medium text-sm truncate">{channel.full_name}</h3>
                      <p className="text-xs text-muted-foreground">@{channel.username} • {formatCount(channel.subscriber_count || 0)} subscribers</p>
                    </div>
                    <Button
                      size="sm"
                      variant={subscribedChannels.has(channel.id) ? "secondary" : "default"}
                      onClick={() => toggleSubscribe(channel.id)}
                      className={cn("rounded-full h-9 px-5 text-xs font-medium", !subscribedChannels.has(channel.id) && "bg-foreground text-background hover:bg-foreground/90")}
                    >
                      {subscribedChannels.has(channel.id) ? (
                        <><Bell className="w-3.5 h-3.5 mr-1.5" />Subscribed</>
                      ) : "Subscribe"}
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* === FEED TAB === */}
      {activeTab === "feed" && (
        <div className="max-w-6xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20"><Play className="w-16 h-16 text-muted-foreground mb-3" /><p className="text-muted-foreground text-sm">No posts yet</p></div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6 p-4">
              {posts.map((post, i) => (
                <motion.div key={post.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.02 }}>
                  <div className="group cursor-pointer" onClick={() => navigate(`/channel-post/${post.id}`)}>
                    {/* Thumbnail */}
                    <div className="rounded-xl overflow-hidden">
                      {post.post_type === "video" && post.video_url ? (
                        <VideoThumbnail src={post.video_url} className="aspect-video" />
                      ) : post.post_type === "image" && post.image_urls?.[0] ? (
                        <div className="aspect-video bg-muted overflow-hidden">
                          <img src={post.image_urls[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                      ) : (
                        <div className="aspect-video bg-muted flex items-center justify-center rounded-xl">
                          <FileText className="w-10 h-10 text-muted-foreground" />
                        </div>
                      )}
                    </div>

                    {/* Meta */}
                    <div className="flex gap-3 mt-3">
                      <Avatar className="w-9 h-9 shrink-0 cursor-pointer" onClick={e => { e.stopPropagation(); navigate(`/channel/${post.channel.username}`); }}>
                        <AvatarImage src={post.channel.avatar_url || ""} />
                        <AvatarFallback className="text-[10px] bg-muted font-bold">{post.channel.full_name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium line-clamp-2 leading-5 group-hover:text-foreground/80 transition-colors">{post.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1 cursor-pointer hover:text-foreground transition-colors" onClick={e => { e.stopPropagation(); navigate(`/channel/${post.channel.username}`); }}>
                          {post.channel.full_name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {formatCount(post.views)} views • {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
