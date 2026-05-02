import { Home, PlusCircle, User, Tv, Film } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";

export function BottomNav() {
  const location = useLocation();
  const { user, profile } = useAuth();

  // YouTube-style: every signed-in user can upload. Guests are sent to sign in.
  const uploadPath = user ? "/upload-video" : "/auth";

  const items = [
    { icon: Home, label: "Home", path: "/" },
    { icon: Film, label: "Shorts", path: "/reels" },
    { icon: PlusCircle, label: "Create", path: uploadPath },
    { icon: Tv, label: "Subscriptions", path: "/channels" },
    { icon: User, label: "You", path: user ? "/profile" : "/auth" },
  ];

  return (
    <nav className="bottom-nav glass-nav safe-bottom">
      <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
        {items.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path + item.label}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1 min-w-[48px] transition-all duration-200 relative",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <motion.div
                whileTap={{ scale: 0.85 }}
                transition={{ type: "spring", stiffness: 400, damping: 17 }}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
              </motion.div>
              <span className={cn(
                "text-[10px] leading-tight",
                isActive ? "font-bold" : "font-medium"
              )}>
                {item.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="bottomnav-indicator"
                  className="absolute -top-1 left-1/2 -translate-x-1/2 w-6 h-0.5 bg-primary rounded-full"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
