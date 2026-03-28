import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Play, Pause, Heart, MessageCircle, Share2, MoreHorizontal, MapPin, Eye, Clock, UserPlus, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { CategoryBadge } from "@/components/ui/CategoryBadge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import breakingFrame from "@/assets/news-frame-breaking.png";
import liveFrame from "@/assets/news-frame-live.png";
import { useIsMobile } from "@/hooks/use-mobile";
import { motion } from "framer-motion";

interface NewsCardProps {
  id: string;
  videoUrl: string;
  thumbnailUrl?: string;
  caption: string;
  category: string;
  city?: string;
  state?: string;
  likes: number;
  views: number;
  createdAt: string;
  reporter: {
    id: string;
    name: string;
    username: string;
    avatarUrl?: string;
    verified?: boolean;
  };
  isLiked?: boolean;
  isSaved?: boolean;
  isLive?: boolean;
  isFeatured?: boolean;
  onLike?: () => void;
  onComment?: () => void;
  onShare?: () => void;
  onSave?: () => void;
  onReporterClick?: () => void;
  variant?: "feed" | "grid" | "compact";
  commentCount?: number;
  index?: number;
}

export function NewsCard({
  id, videoUrl, thumbnailUrl, caption, category, city, state, likes, views, createdAt,
  reporter, isLiked = false, isLive = false, isFeatured = false,
  onLike, onComment, onShare, onReporterClick,
  variant = "feed", commentCount = 0, index = 0,
}: NewsCardProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isMobile = useIsMobile();
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
  const [liked, setLiked] = useState(isLiked);

  useEffect(() => {
    if (!user || !reporter.id || user.id === reporter.id) return;
    supabase.from("follows").select("id").eq("follower_id", user.id).eq("following_id", reporter.id).maybeSingle().then(({ data }) => setIsFollowing(!!data));
  }, [user, reporter.id]);

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) { toast.error("Please sign in to follow"); return; }
    if (user.id === reporter.id) return;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", reporter.id);
        setIsFollowing(false);
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: reporter.id });
        setIsFollowing(true);
        await supabase.from("notifications").insert({ user_id: reporter.id, title: "New Follower", message: `Someone started following you`, type: "follow" });
      }
    } catch (error) { console.error("Follow error:", error); }
    finally { setFollowLoading(false); }
  };

  const handleLikeClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLiked(!liked);
    onLike?.();
  };

  const formatCount = (count: number) => {
    if (count >= 100000) return `${(count / 100000).toFixed(1)} lakh`;
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`;
    return count.toString();
  };

  const location = [city, state].filter(Boolean).join(", ");
  const timeAgo = formatDistanceToNow(new Date(createdAt), { addSuffix: false });
  const handleCardClick = () => navigate(`/news/${id}`);

  const handleWhatsAppShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/news/${id}`;
    const text = encodeURIComponent(`📰 ${caption}\n\n👉 ${url}\n\nvia MSS Newz`);
    window.open(`https://wa.me/?text=${text}`, "_blank");
  };

  const handleNativeShare = (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = `${window.location.origin}/news/${id}`;
    if (navigator.share) { navigator.share({ title: caption, text: caption, url }); }
    else { navigator.clipboard.writeText(url); toast.success("Link copied!"); }
  };

  // ---- Compact/Grid Card ----
  if (variant === "compact" || variant === "grid") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.03, duration: 0.3 }}
        className="group cursor-pointer"
        onClick={handleCardClick}
      >
        <div className="relative aspect-video bg-muted rounded-xl overflow-hidden card-hover-lift">
          {thumbnailUrl ? (
            <img src={thumbnailUrl} alt={caption} className="w-full h-full object-cover" />
          ) : (
            <video src={videoUrl} className="w-full h-full object-cover" muted playsInline preload="metadata" />
          )}
          <div className="absolute bottom-1.5 right-1.5 bg-black/80 text-white text-[11px] font-medium px-1.5 py-0.5 rounded">
            {formatCount(views)} views
          </div>
          <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 bg-black/20">
            <div className="w-10 h-10 rounded-full bg-primary/90 flex items-center justify-center shadow-lg">
              <Play className="w-4 h-4 text-primary-foreground ml-0.5" fill="currentColor" />
            </div>
          </div>
          {isLive && <div className="absolute top-2 left-2"><LiveBadge variant="live" /></div>}
          {isFeatured && !isLive && <div className="absolute top-2 left-2"><LiveBadge variant="breaking" /></div>}
        </div>

        <div className="flex gap-2.5 mt-2.5 px-0.5">
          <Avatar className="w-9 h-9 shrink-0 cursor-pointer mt-0.5" onClick={(e) => { e.stopPropagation(); navigate(`/profile/${reporter.username}`); }}>
            <AvatarImage src={reporter.avatarUrl} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-bold">{reporter.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground line-clamp-2 leading-snug">{caption}</p>
            <p className="text-xs text-muted-foreground mt-1">{reporter.name}</p>
            <p className="text-xs text-muted-foreground">{formatCount(views)} views · {timeAgo} ago</p>
          </div>
        </div>
      </motion.div>
    );
  }

  // ---- Feed Card (mobile) ----
  const overlayFrame = isLive ? liveFrame : isFeatured ? breakingFrame : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04, duration: 0.3 }}
      className="news-card bg-card mb-3"
    >
      <div className="relative aspect-video bg-muted cursor-pointer" onClick={handleCardClick}>
        {thumbnailUrl ? (
          <img src={thumbnailUrl} alt={caption} className="w-full h-full object-cover" />
        ) : (
          <video src={videoUrl} className="w-full h-full object-cover" muted playsInline preload="metadata" />
        )}
        {overlayFrame && <img src={overlayFrame} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none z-10" />}
        <div className="absolute bottom-2 right-2 bg-black/80 text-white text-[11px] font-medium px-1.5 py-0.5 rounded z-20">
          {formatCount(views)} views
        </div>
        <div className="absolute inset-0 flex items-center justify-center z-20 opacity-0 hover:opacity-100 transition-all duration-300 bg-black/20">
          <div className="w-14 h-14 rounded-full bg-primary/90 flex items-center justify-center shadow-glow">
            <Play className="w-6 h-6 text-primary-foreground ml-0.5" fill="currentColor" />
          </div>
        </div>
        {isLive && <div className="absolute top-3 left-3 z-30"><LiveBadge variant="live" /></div>}
        {isFeatured && !isLive && <div className="absolute top-3 left-3 z-30"><LiveBadge variant="breaking" /></div>}
      </div>

      <div className="flex gap-3 px-3 sm:px-4 py-3">
        <Avatar className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate(`/profile/${reporter.username}`); }}>
          <AvatarImage src={reporter.avatarUrl} />
          <AvatarFallback className="bg-primary text-primary-foreground text-sm font-bold">{reporter.name.charAt(0)}</AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className={cn("text-sm font-medium text-foreground leading-snug cursor-pointer", !isCaptionExpanded && "line-clamp-2")} onClick={(e) => { e.stopPropagation(); setIsCaptionExpanded(!isCaptionExpanded); }}>
            {caption}
          </p>
          <div className="flex items-center gap-1.5 mt-1 text-xs text-muted-foreground flex-wrap">
            <span className="hover:text-foreground cursor-pointer" onClick={(e) => { e.stopPropagation(); navigate(`/profile/${reporter.username}`); }}>{reporter.name}</span>
            <span>·</span>
            <span>{formatCount(views)} views</span>
            <span>·</span>
            <span>{timeAgo} ago</span>
            {location && (<><span>·</span><span className="flex items-center gap-0.5"><MapPin className="w-3 h-3" />{location}</span></>)}
          </div>
        </div>
        <button className="shrink-0 mt-1 text-muted-foreground hover:text-foreground transition-colors"><MoreHorizontal className="w-5 h-5" /></button>
      </div>

      <div className="flex items-center gap-3 sm:gap-4 px-3 sm:px-4 pb-3 flex-wrap">
        <motion.button
          whileTap={{ scale: 1.3 }}
          transition={{ type: "spring", stiffness: 400 }}
          onClick={handleLikeClick}
          className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
        >
          <Heart className={cn("w-5 h-5 transition-all", liked && "text-primary fill-primary")} />
          <span className="text-xs font-medium">{formatCount(likes)}</span>
        </motion.button>
        <button onClick={(e) => { e.stopPropagation(); handleCardClick(); }} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
          <MessageCircle className="w-5 h-5" />
          <span className="text-xs font-medium">{commentCount}</span>
        </button>
        <button onClick={handleNativeShare} className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors">
          <Share2 className="w-5 h-5" />
          <span className="text-xs font-medium hidden sm:inline">Share</span>
        </button>
        <div className="flex-1" />
        <button onClick={handleWhatsAppShare} className="whatsapp-btn text-xs">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
          </svg>
          <span className="hidden sm:inline">WhatsApp</span>
        </button>
      </div>
    </motion.div>
  );
}
