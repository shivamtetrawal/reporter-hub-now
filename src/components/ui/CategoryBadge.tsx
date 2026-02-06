import { cn } from "@/lib/utils";
import { NEWS_CATEGORIES } from "@/lib/constants";

interface CategoryBadgeProps {
  category: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}

export function CategoryBadge({ category, className, size = "md" }: CategoryBadgeProps) {
  const categoryConfig = NEWS_CATEGORIES.find(c => c.value === category);
  
  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px]",
    md: "px-2.5 py-1 text-xs",
    lg: "px-3 py-1.5 text-sm",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center font-medium rounded-full border uppercase tracking-wide",
        sizeClasses[size],
        categoryConfig?.color || "badge-national",
        className
      )}
    >
      {categoryConfig?.label || category}
    </span>
  );
}
