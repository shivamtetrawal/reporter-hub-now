import { Home, Search, Bell, User, Upload, Shield } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const navItems = [
  { icon: Home, label: "Home", path: "/" },
  { icon: Search, label: "Explore", path: "/explore" },
  { icon: Upload, label: "Upload", path: "/upload", roles: ["reporter", "bureau", "admin"] },
  { icon: Bell, label: "Alerts", path: "/notifications" },
  { icon: User, label: "Profile", path: "/profile" },
];

export function BottomNav() {
  const location = useLocation();
  const { profile } = useAuth();

  const visibleItems = navItems.filter(item => {
    if (!item.roles) return true;
    if (!profile) return false;
    return item.roles.includes(profile.role);
  });

  // Add admin/bureau panel link if user has that role
  const adminItems = [];
  if (profile?.role === "admin") {
    adminItems.push({ icon: Shield, label: "Admin", path: "/admin" });
  } else if (profile?.role === "bureau") {
    adminItems.push({ icon: Shield, label: "Bureau", path: "/bureau" });
  }

  const allItems = [...visibleItems, ...adminItems];

  return (
    <nav className="bottom-nav safe-bottom border-t border-border/50">
      <div className="flex items-center justify-around px-2 py-2">
        {allItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "relative flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition-colors",
                isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="nav-indicator"
                  className="absolute inset-0 bg-primary/10 rounded-xl"
                  transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
                />
              )}
              <Icon className="w-5 h-5 relative z-10" />
              <span className="text-[10px] font-medium relative z-10">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
