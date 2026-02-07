import { Home, Search, PlusCircle, Bell, User, Shield } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { icon: Home, label: "होम", labelEn: "Home", path: "/" },
  { icon: Search, label: "डिस्कवर", labelEn: "Explore", path: "/explore" },
  { icon: PlusCircle, label: "बनाएं", labelEn: "Create", path: "/upload", roles: ["reporter", "bureau", "admin"] },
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
  } else if (profile?.role === "bureau") {
    adminItems.push({ icon: Shield, label: "ब्यूरो", labelEn: "Bureau", path: "/bureau" });
  }

  const allItems = [...visibleItems, ...adminItems];

  return (
    <nav className="bottom-nav safe-bottom">
      <div className="flex items-center justify-around px-1 py-1.5">
        {allItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-2 py-1.5 rounded-lg transition-colors min-w-[52px]",
                isActive ? "text-primary" : "text-muted-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute -top-1.5 w-5 h-0.5 bg-primary rounded-full"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <Icon className={cn("w-5 h-5", isActive && "text-primary")} />
              <span className="text-[9px] font-medium leading-tight">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
