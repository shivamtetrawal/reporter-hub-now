import { Home, Search, PlusCircle, Bell, User, Shield } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { icon: Home, label: "होम", labelEn: "Home", path: "/" },
  { icon: Search, label: "डिस्कवर", labelEn: "Explore", path: "/explore" },
  { icon: PlusCircle, label: "बनाएं", labelEn: "Create", path: "/upload", roles: ["reporter", "bureau", "state_bureau", "admin"] },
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
    <nav className="bottom-nav safe-bottom backdrop-blur-xl bg-card/95">
      <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
        {allItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-xl transition-all min-w-[52px]",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-1.5 w-6 h-[3px] bg-primary rounded-full"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <Icon className={cn("w-5 h-5 transition-transform", isActive && "text-primary scale-110")} strokeWidth={isActive ? 2.5 : 2} />
              <span className={cn("text-[9px] font-medium leading-tight", isActive && "font-semibold")}>{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
