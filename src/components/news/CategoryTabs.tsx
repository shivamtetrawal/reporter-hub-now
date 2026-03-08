import { useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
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
      className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide px-4 py-2.5"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.value;
        return (
          <button
            key={tab.value}
            ref={isActive ? activeRef : null}
            onClick={() => onTabChange(tab.value)}
            className={cn(
              "relative whitespace-nowrap px-4 py-1.5 text-[13px] font-medium transition-all duration-200 shrink-0 interactive",
              variant === "primary" ? (
                cn(
                  "rounded-full",
                  isActive
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                    : "bg-muted/70 text-muted-foreground hover:text-foreground hover:bg-muted"
                )
              ) : (
                cn(
                  "rounded-none border-b-2 px-3 py-2.5",
                  isActive
                    ? "text-primary border-primary font-semibold"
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
  { value: "for_you", label: "🔥 For You" },
  { value: "new", label: "⚡ New" },
  ...NEWS_CATEGORIES.slice(0, 6).map(c => ({ value: c.value, label: c.label })),
];

export const STATE_TABS = [
  { value: "all", label: "🏠 HOME" },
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
