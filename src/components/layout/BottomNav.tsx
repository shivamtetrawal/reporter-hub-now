import { Home, Search, PlusCircle, User, Tv } from "lucide-react";
import { NavLink, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

export function BottomNav() {
  const location = useLocation();
  const { profile } = useAuth();

  // Determine upload path based on role
  const getUploadPath = () => {
    if (!profile) return null;
    if (profile.role === "channel") return "/channel-upload";
    if (["reporter", "bureau", "state_bureau", "admin"].includes(profile.role)) return "/upload";
    return null;
  };

  const uploadPath = getUploadPath();

  // Always show exactly 5 tabs - YouTube style
  const items = [
    { icon: Home, label: "होम", path: "/" },
    { icon: Search, label: "डिस्कवर", path: "/explore" },
    ...(uploadPath
      ? [{ icon: PlusCircle, label: "बनाएं", path: uploadPath }]
      : [{ icon: Tv, label: "चैनल", path: "/channels" }]),
    { icon: Tv, label: uploadPath ? "चैनल" : "चैनल", path: uploadPath ? "/channels" : "/channels" },
    { icon: User, label: "प्रोफ़ाइल", path: "/profile" },
  ];

  // Deduplicate - if upload path exists we have both create + channels; otherwise channels appears once
  const finalItems = uploadPath
    ? [
        { icon: Home, label: "होम", path: "/" },
        { icon: Search, label: "डिस्कवर", path: "/explore" },
        { icon: PlusCircle, label: "बनाएं", path: uploadPath },
        { icon: Tv, label: "चैनल", path: "/channels" },
        { icon: User, label: "प्रोफ़ाइल", path: "/profile" },
      ]
    : [
        { icon: Home, label: "होम", path: "/" },
        { icon: Search, label: "डिस्कवर", path: "/explore" },
        { icon: Tv, label: "चैनल", path: "/channels" },
        { icon: PlusCircle, label: "बनाएं", path: "/auth?mode=register" },
        { icon: User, label: "प्रोफ़ाइल", path: "/profile" },
      ];

  return (
    <nav className="bottom-nav safe-bottom bg-card">
      <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
        {finalItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path + item.label}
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
