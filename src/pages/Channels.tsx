import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Search, Play, Image, FileText, Heart, Eye, Users, Loader2, Tv, TrendingUp } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

interface ChannelProfile {
  id: string;
  full_name: string;
  username: string;
  avatar_url: string | null;
  subscriber_count?: number;
}

interface ChannelPost {
  id: string;
  channel_id: string;
  post_type: string;
  title: string;
  description: string | null;
  video_url: string | null;
  image_urls: string[] | null;
  content: string | null;
  thumbnail_url: string | null;
  views: number;
  likes: number;
  created_at: string;
  channel: {
    id: string;
    full_name: string;
    username: string;
    avatar_url: string | null;
  };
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
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name, username, avatar_url")
      .eq("role", "channel" as any)
      .order("created_at", { ascending: false });

    if (data) {
      const channelIds = data.map(c => c.id);
      const { data: subs } = await supabase
        .from("channel_subscriptions")
        .select("channel_id")
        .in("channel_id", channelIds);

      const countMap = new Map<string, number>();
      (subs || []).forEach(s => countMap.set(s.channel_id, (countMap.get(s.channel_id) || 0) + 1));
      setChannels(data.map(c => ({ ...c, subscriber_count: countMap.get(c.id) || 0 })));
    }
  }, []);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from("channel_posts")
      .select(`id, channel_id, post_type, title, description, video_url, image_urls, content, thumbnail_url, views, likes, created_at,
        channel:profiles!channel_posts_channel_id_fkey(id, full_name, username, avatar_url)`)
      .eq("status", "approved" as any)
      .order("created_at", { ascending: false })
      .limit(50);

    const formatted = (data || []).map(item => ({
      ...item,
      channel: Array.isArray(item.channel) ? item.channel[0] : item.channel,
    })) as ChannelPost[];
    setPosts(formatted);
    setLoading(false);
  }, []);

  const fetchSubscriptions = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("channel_subscriptions")
      .select("channel_id")
      .eq("subscriber_id", user.id);
    if (data) setSubscribedChannels(new Set(data.map(s => s.channel_id)));
  }, [user]);

  useEffect(() => {
    fetchChannels();
    fetchPosts();
    fetchSubscriptions();
  }, [fetchChannels, fetchPosts, fetchSubscriptions]);

  const toggleSubscribe = async (channelId: string) => {
    if (!user) { toast.error("Please sign in to subscribe"); return; }
    const isSubscribed = subscribedChannels.has(channelId);
    try {
      if (isSubscribed) {
        await supabase.from("channel_subscriptions").delete().eq("subscriber_id", user.id).eq("channel_id", channelId);
        setSubscribedChannels(prev => { const n = new Set(prev); n.delete(channelId); return n; });
        setChannels(prev => prev.map(c => c.id === channelId ? { ...c, subscriber_count: Math.max(0, (c.subscriber_count || 1) - 1) } : c));
      } else {
        await supabase.from("channel_subscriptions").insert({ subscriber_id: user.id, channel_id: channelId });
        setSubscribedChannels(prev => new Set(prev).add(channelId));
        setChannels(prev => prev.map(c => c.id === channelId ? { ...c, subscriber_count: (c.subscriber_count || 0) + 1 } : c));
      }
    } catch (e) { console.error(e); }
  };

  const filteredChannels = channels.filter(c =>
    c.full_name.toLowerCase().includes(search.toLowerCase()) ||
    c.username.toLowerCase().includes(search.toLowerCase())
  );

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  return (
    <AppLayout headerTitle="Channels">
      {/* Tabs */}
      <div className="flex border-b border-border sticky top-[52px] z-30 bg-card/95 backdrop-blur-xl">
        {["feed", "channels"].map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab as any)}
            className={cn(
              "flex-1 py-3 text-sm font-medium capitalize transition-colors relative flex items-center justify-center gap-2",
              activeTab === tab ? "text-primary" : "text-muted-foreground"
            )}
          >
            {tab === "feed" ? <><TrendingUp className="w-4 h-4" /> Latest Posts</> : <><Tv className="w-4 h-4" /> All Channels</>}
            {activeTab === tab && (
              <motion.div layoutId="channel-tab" className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-t-full" />
            )}
          </button>
        ))}
      </div>

      {activeTab === "channels" && (
        <div className="p-4 space-y-4 max-w-4xl mx-auto">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search channels..." className="pl-10 h-11 rounded-xl" value={search} onChange={e => setSearch(e.target.value)} />
          </div>

          {filteredChannels.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Tv className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground text-sm">No channels found</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredChannels.map((channel, i) => (
                <motion.div
                  key={channel.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                >
                  <Card className="overflow-hidden group hover:shadow-lg transition-all border-border hover:border-primary/30">
                    {/* Banner gradient */}
                    <div className="h-20 bg-gradient-to-br from-primary/20 via-accent/10 to-primary/5 relative">
                      <div className="absolute -bottom-8 left-4">
                        <Avatar
                          className="w-16 h-16 border-4 border-card shadow-lg cursor-pointer"
                          onClick={() => navigate(`/channel/${channel.username}`)}
                        >
                          <AvatarImage src={channel.avatar_url || ""} />
                          <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">
                            {channel.full_name[0]}
                          </AvatarFallback>
                        </Avatar>
                      </div>
                    </div>
                    <CardContent className="pt-10 pb-4 px-4">
                      <div
                        className="cursor-pointer"
                        onClick={() => navigate(`/channel/${channel.username}`)}
                      >
                        <h3 className="font-headline text-base truncate group-hover:text-primary transition-colors">
                          {channel.full_name}
                        </h3>
                        <p className="text-xs text-muted-foreground">@{channel.username}</p>
                      </div>
                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Users className="w-3.5 h-3.5" />
                          <span className="font-semibold text-foreground">{formatCount(channel.subscriber_count || 0)}</span>
                          <span>subscribers</span>
                        </div>
                        <Button
                          size="sm"
                          variant={subscribedChannels.has(channel.id) ? "outline" : "default"}
                          onClick={() => toggleSubscribe(channel.id)}
                          className="rounded-full h-8 px-4 text-xs"
                        >
                          {subscribedChannels.has(channel.id) ? "Subscribed ✓" : "Subscribe"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "feed" && (
        <div className="max-w-4xl mx-auto">
          {loading ? (
            <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : posts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <Play className="w-12 h-12 text-muted-foreground mb-3" />
              <p className="text-muted-foreground text-sm">No channel posts yet</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
              {posts.map((post, i) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                >
                  <Card className="overflow-hidden group hover:shadow-lg transition-all border-border hover:border-primary/20 cursor-pointer">
                    {/* Media */}
                    {post.post_type === "video" && post.video_url && (
                      <div className="aspect-video bg-black relative overflow-hidden">
                        <video src={post.video_url} className="w-full h-full object-cover" preload="metadata" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                          <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                            <Play className="w-6 h-6 text-primary-foreground ml-0.5" fill="currentColor" />
                          </div>
                        </div>
                        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/70 rounded-full px-2 py-0.5 text-[10px] text-white">
                          <Eye className="w-3 h-3" /> {formatCount(post.views)}
                        </div>
                      </div>
                    )}
                    {post.post_type === "image" && post.image_urls && post.image_urls.length > 0 && (
                      <div className="aspect-video bg-muted overflow-hidden">
                        <img src={post.image_urls[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      </div>
                    )}
                    {post.post_type === "text" && (
                      <div className="aspect-[16/7] bg-gradient-to-br from-primary/5 to-accent/5 flex items-center justify-center p-6">
                        <FileText className="w-10 h-10 text-muted-foreground" />
                      </div>
                    )}

                    <CardContent className="p-4">
                      <h3 className="font-medium text-sm line-clamp-2 mb-2 group-hover:text-primary transition-colors">
                        {post.title}
                      </h3>
                      {post.post_type === "text" && post.content && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{post.content}</p>
                      )}
                      <div className="flex items-center gap-3">
                        <Avatar
                          className="w-8 h-8 cursor-pointer"
                          onClick={(e) => { e.stopPropagation(); navigate(`/channel/${post.channel.username}`); }}
                        >
                          <AvatarImage src={post.channel.avatar_url || ""} />
                          <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-bold">
                            {post.channel.full_name[0]}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <p
                            className="text-xs font-medium truncate cursor-pointer hover:text-primary transition-colors"
                            onClick={(e) => { e.stopPropagation(); navigate(`/channel/${post.channel.username}`); }}
                          >
                            {post.channel.full_name}
                          </p>
                          <p className="text-[10px] text-muted-foreground">
                            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                          <span className="flex items-center gap-0.5"><Eye className="w-3 h-3" /> {formatCount(post.views)}</span>
                          <span className="flex items-center gap-0.5"><Heart className="w-3 h-3" /> {formatCount(post.likes)}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      )}
    </AppLayout>
  );
}
