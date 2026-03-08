import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Heart, UserPlus, CheckCircle, XCircle, DollarSign, Video, Megaphone, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { AppLayout } from "@/components/layout/AppLayout";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string | null;
  data: unknown;
  read: boolean;
  created_at: string;
}

const notificationConfig: Record<string, { icon: typeof Bell; color: string; bg: string }> = {
  like: { icon: Heart, color: "text-red-500", bg: "bg-red-500/10" },
  follow: { icon: UserPlus, color: "text-blue-500", bg: "bg-blue-500/10" },
  approved: { icon: CheckCircle, color: "text-green-500", bg: "bg-green-500/10" },
  rejected: { icon: XCircle, color: "text-red-500", bg: "bg-red-500/10" },
  payout: { icon: DollarSign, color: "text-yellow-500", bg: "bg-yellow-500/10" },
  new_video: { icon: Video, color: "text-purple-500", bg: "bg-purple-500/10" },
  new_user: { icon: UserPlus, color: "text-blue-500", bg: "bg-blue-500/10" },
  new_content: { icon: Video, color: "text-purple-500", bg: "bg-purple-500/10" },
  broadcast: { icon: Megaphone, color: "text-orange-500", bg: "bg-orange-500/10" },
};

export default function NotificationsPage() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const fetchNotifications = async () => {
      try {
        const { data, error } = await supabase
          .from("notifications")
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(50);
        if (error) throw error;
        setNotifications(data || []);
      } catch (error) {
        console.error("Error fetching notifications:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();

    const channel = supabase
      .channel("user-notifications")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => { setNotifications((prev) => [payload.new as Notification, ...prev]); }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [user]);

  const markAsRead = async (id: string) => {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllAsRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", user.id).eq("read", false);
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  if (!user) {
    return (
      <AppLayout headerTitle="Notifications">
        <div className="flex flex-col items-center justify-center h-[60vh] text-center px-4">
          <div className="w-20 h-20 rounded-full bg-muted flex items-center justify-center mb-5">
            <Bell className="w-9 h-9 text-muted-foreground" />
          </div>
          <p className="text-muted-foreground font-medium">Sign in to view your notifications</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout headerTitle="Notifications">
      <div className="p-4 max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <h2 className="font-headline text-2xl">Notifications</h2>
            {unreadCount > 0 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="px-2.5 py-0.5 text-xs font-bold bg-primary text-primary-foreground rounded-full shadow-glow/20"
              >
                {unreadCount}
              </motion.span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm" onClick={markAllAsRead} className="text-primary hover:text-primary/80 gap-1.5">
              <CheckCheck className="w-4 h-4" /> Mark all read
            </Button>
          )}
        </div>

        {/* Loading state */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-start gap-3.5 p-4 rounded-2xl bg-card border border-border/50">
                <Skeleton className="w-11 h-11 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!loading && notifications.length === 0 && (
          <div className="flex flex-col items-center justify-center h-[50vh] text-center">
            <div className="w-24 h-24 rounded-full bg-muted/50 flex items-center justify-center mb-5">
              <Bell className="w-10 h-10 text-muted-foreground/50" />
            </div>
            <p className="text-foreground font-medium mb-1">No notifications yet</p>
            <p className="text-sm text-muted-foreground">
              Follow reporters to get notified when they post
            </p>
          </div>
        )}

        {/* Notifications list */}
        <AnimatePresence>
          <div className="space-y-2">
            {notifications.map((notification, index) => {
              const config = notificationConfig[notification.type] || { icon: Bell, color: "text-muted-foreground", bg: "bg-muted" };
              const Icon = config.icon;

              return (
                <motion.div
                  key={notification.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.03, duration: 0.25 }}
                  onClick={() => markAsRead(notification.id)}
                  className={cn(
                    "flex items-start gap-3.5 p-4 rounded-2xl cursor-pointer transition-all duration-200",
                    notification.read
                      ? "bg-card hover:bg-muted/30"
                      : "bg-primary/5 border border-primary/15 hover:bg-primary/8 shadow-sm"
                  )}
                >
                  <div className={cn("w-11 h-11 rounded-full flex items-center justify-center shrink-0", config.bg)}>
                    <Icon className={cn("w-5 h-5", config.color)} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm leading-snug", notification.read ? "text-foreground" : "font-semibold text-foreground")}>
                      {notification.title}
                    </p>
                    {notification.message && (
                      <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">
                        {notification.message}
                      </p>
                    )}
                    <p className="text-[11px] text-muted-foreground/60 mt-1.5">
                      {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                    </p>
                  </div>
                  {!notification.read && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 mt-2 shadow-glow/30"
                    />
                  )}
                </motion.div>
              );
            })}
          </div>
        </AnimatePresence>
      </div>
    </AppLayout>
  );
}
