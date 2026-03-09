import { Home, Search, PlusCircle, Bell, User, Shield, Tv } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { icon: Home, label: "होम", labelEn: "Home", path: "/" },
  { icon: Search, label: "डिस्कवर", labelEn: "Explore", path: "/explore" },
  { icon: Tv, label: "चैनल", labelEn: "Channels", path: "/channels" },
  { icon: PlusCircle, label: "बनाएं", labelEn: "Create", path: "/upload", roles: ["reporter", "bureau", "state_bureau", "admin"] },
  { icon: PlusCircle, label: "पोस्ट", labelEn: "Post", path: "/channel-upload", roles: ["channel"] },
  { icon: Bell, label: "नोटिफिकेशन", labelEn: "Alerts", path: "/notifications" },
  { icon: User, label: "प्रोफ़ाइल", labelEn: "Profile", path: "/profile" },
];

export function BottomNav() {
  const location = useLocation();
  const { profile } = useAuth();

  const visibleItems = navItems.filter(item => {
    if (!item.roles) return true;
    if (!profile) return false;
    return item.roles.includes(profile.role);
  });

  const adminItems = [];
  if (profile?.role === "admin") {
    adminItems.push({ icon: Shield, label: "एडमिन", labelEn: "Admin", path: "/admin" });
  } else if (profile?.role === "state_bureau") {
    adminItems.push({ icon: Shield, label: "राज्य ब्यूरो", labelEn: "State Bureau", path: "/state-bureau" });
  } else if (profile?.role === "bureau") {
    adminItems.push({ icon: Shield, label: "ब्यूरो", labelEn: "Bureau", path: "/bureau" });
  }

  const allItems = [...visibleItems, ...adminItems];

  return (
    <nav className="bottom-nav safe-bottom backdrop-blur-2xl bg-card/90">
      <div className="flex items-center justify-around px-1 py-1 max-w-lg mx-auto">
        {allItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-2xl transition-all duration-200 min-w-[48px] interactive",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-1 w-8 h-[3px] rounded-full bg-primary shadow-glow"
                  transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}
                />
              )}
              <motion.div
                animate={isActive ? { scale: 1.15, y: -1 } : { scale: 1, y: 0 }}
                transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
              </motion.div>
              <span className={cn(
                "text-[9px] leading-tight transition-all",
                isActive ? "font-bold" : "font-medium"
              )}>
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
