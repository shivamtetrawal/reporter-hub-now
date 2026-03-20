import { Home, Search, PlusCircle, Bell, User, Shield, Tv } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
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
    <nav className="bottom-nav safe-bottom bg-card">
      <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
        {allItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={cn(
                "flex flex-col items-center gap-0.5 px-3 py-1 min-w-[48px] transition-colors",
                isActive
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.5 : 1.8} />
              <span className={cn(
                "text-[10px] leading-tight",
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
