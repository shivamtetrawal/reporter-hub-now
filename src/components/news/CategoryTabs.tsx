import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { NEWS_CATEGORIES } from "@/lib/constants";

interface CategoryTabsProps {
  tabs: Array<{ value: string; label: string }>;
  activeTab: string;
  onTabChange: (value: string) => void;
  variant?: "primary" | "secondary";
}

export function CategoryTabs({ tabs, activeTab, onTabChange, variant = "primary" }: CategoryTabsProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (activeRef.current && scrollRef.current) {
      const container = scrollRef.current;
      const button = activeRef.current;
      const scrollLeft = button.offsetLeft - container.offsetWidth / 2 + button.offsetWidth / 2;
      container.scrollTo({ left: scrollLeft, behavior: "smooth" });
    }
  }, [activeTab]);

  return (
    <div
      ref={scrollRef}
      className="flex items-center gap-2 overflow-x-auto scrollbar-hide px-4 py-2.5"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value;
        return (
          <button
            key={tab.value}
            ref={isActive ? activeRef : null}
            onClick={() => onTabChange(tab.value)}
            className={cn(
              "whitespace-nowrap shrink-0 transition-colors duration-150",
              variant === "primary" ? (
                cn(
                  "px-3 py-1.5 rounded-lg text-[13px] font-medium",
                  isActive
                    ? "bg-foreground text-background"
                    : "bg-secondary text-foreground hover:bg-secondary/80"
                )
              ) : (
                cn(
                  "px-3 py-2 text-[13px] font-medium border-b-2",
                  isActive
                    ? "text-foreground border-foreground"
                    : "text-muted-foreground border-transparent hover:text-foreground hover:border-border"
                )
              )
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}

export const HOME_TABS = [
  { value: "for_you", label: "All" },
  { value: "new", label: "New" },
  ...NEWS_CATEGORIES.slice(0, 6).map(c => ({ value: c.value, label: c.label })),
];

export const STATE_TABS = [
  { value: "all", label: "All" },
  { value: "Delhi", label: "Delhi" },
  { value: "Haryana", label: "Haryana" },
  { value: "Uttar Pradesh", label: "UP" },
  { value: "Bihar", label: "Bihar" },
  { value: "Maharashtra", label: "Maharashtra" },
  { value: "Karnataka", label: "Karnataka" },
  { value: "Tamil Nadu", label: "Tamil Nadu" },
  { value: "Gujarat", label: "Gujarat" },
  { value: "Rajasthan", label: "Rajasthan" },
  { value: "West Bengal", label: "West Bengal" },
  { value: "Kerala", label: "Kerala" },
  { value: "Telangana", label: "Telangana" },
  { value: "Andhra Pradesh", label: "AP" },
];
