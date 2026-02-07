import { ChevronRight } from "lucide-react";

interface NewsSectionProps {
  title: string;
  onViewMore?: () => void;
  children: React.ReactNode;
}

export function NewsSection({ title, onViewMore, children }: NewsSectionProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center justify-between px-4 py-2">
        <h2 className="font-headline text-xl text-foreground">{title}</h2>
        {onViewMore && (
          <button
            onClick={onViewMore}
            className="flex items-center gap-0.5 text-primary text-sm font-medium"
          >
            View More
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
      <div className="px-4 space-y-3">
        {children}
      </div>
    </div>
  );
}
