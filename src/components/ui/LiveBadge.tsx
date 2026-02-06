import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface LiveBadgeProps {
  className?: string;
  variant?: "live" | "breaking" | "trending" | "exclusive";
}

export function LiveBadge({ className, variant = "live" }: LiveBadgeProps) {
  const variants = {
    live: {
      bg: "bg-gradient-live",
      text: "LIVE",
      pulse: true,
    },
    breaking: {
      bg: "bg-gradient-breaking",
      text: "BREAKING",
      pulse: true,
    },
    trending: {
      bg: "bg-gradient-news",
      text: "TRENDING",
      pulse: false,
    },
    exclusive: {
      bg: "bg-news-gold",
      text: "EXCLUSIVE",
      pulse: false,
    },
  };

  const config = variants[variant];

  return (
    <motion.div
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded font-headline text-xs tracking-wider text-white",
        config.bg,
        config.pulse && "live-pulse",
        className
      )}
    >
      {config.pulse && (
        <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
      )}
      {config.text}
    </motion.div>
  );
}
