import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { Search, Play, Image, FileText, Heart, Eye, Loader2 } from "lucide-react";
import { ChannelCardSkeleton } from "@/components/ui/ShimmerSkeleton";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { motion } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { FeedAdBanner } from "@/components/ads/FeedAdBanner";

interface ChannelPost {
  id: string; channel_id: string; post_type: string; title: string; description: string | null;
  video_url: string | null; image_urls: string[] | null; content: string | null; thumbnail_url: string | null;
  views: number; likes: number; created_at: string;
  channel: { id: string; full_name: string; username: string; avatar_url: string | null };
}

function VideoThumbnail({ src, thumbnailUrl, className }: { src: string; thumbnailUrl?: string | null; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden bg-black group", className)}>
      {thumbnailUrl ? (
        <img src={thumbnailUrl} alt="" className="w-full h-full object-cover" />
      ) : (
        <video src={src} className="w-full h-full object-cover" preload="metadata" muted playsInline />
      )}
      <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-all duration-300">
        <div className="w-12 h-12 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
          <Play className="w-5 h-5 text-primary-foreground ml-0.5" fill="currentColor" />
        </div>
      </div>
    </div>
  );
}

export default function ChannelsPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [posts, setPosts] = useState<ChannelPost[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from("channel_posts")
      .select(`id, channel_id, post_type, title, description, video_url, image_urls, content, thumbnail_url, views, likes, created_at, channel:profiles!channel_posts_channel_id_fkey(id, full_name, username, avatar_url)`)
      .eq("status", "approved" as any)
      .order("created_at", { ascending: false })
      .limit(50);
    const mapped = (data || []).map(item => ({ ...item, channel: Array.isArray(item.channel) ? item.channel[0] : item.channel })) as ChannelPost[];
    for (let i = mapped.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [mapped[i], mapped[j]] = [mapped[j], mapped[i]];
    }
    setPosts(mapped);
    setLoading(false);
  }, []);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const filteredPosts = posts.filter(p =>
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.channel?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.channel?.username?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AppLayout headerTitle="Channels">
      {/* Search Bar */}
      <div className="sticky top-[52px] z-30 glass-header px-3 py-2.5">
        <div className="relative max-w-xl mx-auto">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search videos, channels..."
            className="pl-10 h-10 rounded-full bg-muted/60 border-0 focus-visible:ring-1 focus-visible:ring-primary/30 text-sm transition-all duration-200"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Video Grid */}
      <div className="max-w-6xl mx-auto">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <ChannelCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-20 h-20 rounded-full bg-muted/50 flex items-center justify-center mb-4">
              <Play className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm font-medium">{search ? "No results found" : "No videos yet"}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-4 gap-y-6 p-4">
            {/* Top banner ad */}
            <div className="col-span-full">
              <FeedAdBanner placement="channels" variant="banner" />
            </div>
            {filteredPosts.map((post, i) => (
              <React.Fragment key={post.id}>
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.3 }}
                >
                  <div className="group cursor-pointer" onClick={() => navigate(`/channel-post/${post.id}`)}>
                    <div className="rounded-xl overflow-hidden card-hover-lift">
                      {post.post_type === "video" && post.video_url ? (
                        <VideoThumbnail src={post.video_url} thumbnailUrl={post.thumbnail_url} className="aspect-video" />
                      ) : post.post_type === "image" && post.image_urls?.[0] ? (
                        <div className="aspect-video bg-muted overflow-hidden relative">
                          <img src={post.image_urls[0]} alt={post.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                        </div>
                      ) : (
                        <div className="aspect-video bg-muted flex items-center justify-center rounded-xl">
                          <FileText className="w-10 h-10 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex gap-3 mt-3">
                      <Avatar className="w-9 h-9 shrink-0 cursor-pointer" onClick={e => { e.stopPropagation(); navigate(`/channel/${post.channel.username}`); }}>
                        <AvatarImage src={post.channel.avatar_url || ""} />
                        <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">{post.channel.full_name[0]}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-medium line-clamp-2 leading-5 group-hover:text-primary/80 transition-colors">{post.title}</h3>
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
                {(i + 1) % 6 === 0 && (
                  <div className="col-span-full">
                    <FeedAdBanner placement="channels" variant="banner" />
                  </div>
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
