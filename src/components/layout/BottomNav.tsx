import { Home, Search, PlusCircle, User, Tv, Film, Library } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { motion } from "framer-motion";

export function BottomNav() {
  const location = useLocation();
  const { user, profile } = useAuth();

  const getUploadPath = (): string | null => {
    if (!user || !profile) return null;
    if (profile.role === "channel") return "/channel-upload";
    if (["reporter", "bureau", "state_bureau", "admin"].includes(profile.role)) return "/upload";
    if (profile.role === "paid") return "/upload-reel";
    return null;
  };

  const uploadPath = getUploadPath();

  const items = uploadPath
    ? [
        { icon: Home, label: "होम", path: "/" },
        { icon: Search, label: "डिस्कवर", path: "/explore" },
        { icon: PlusCircle, label: "बनाएं", path: uploadPath },
        { icon: Film, label: "रील्स", path: "/reels" },
        { icon: Tv, label: "चैनल", path: "/channels" },
        { icon: User, label: "प्रोफ़ाइल", path: "/profile" },
      ]
    : [
        { icon: Home, label: "होम", path: "/" },
        { icon: Search, label: "डिस्कवर", path: "/explore" },
        { icon: Film, label: "रील्स", path: "/reels" },
        { icon: Tv, label: "चैनल", path: "/channels" },
        { icon: User, label: "प्रोफ़ाइल", path: user ? "/profile" : "/auth" },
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
