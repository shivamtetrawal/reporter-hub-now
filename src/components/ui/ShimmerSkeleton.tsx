import { cn } from "@/lib/utils";

interface ShimmerSkeletonProps {
  className?: string;
}

export function ShimmerSkeleton({ className }: ShimmerSkeletonProps) {
  return <div className={cn("shimmer", className)} />;
}

export function NewsCardSkeleton() {
  return (
    <div className="glass-card rounded-xl overflow-hidden">
      <ShimmerSkeleton className="w-full aspect-video" />
      <div className="p-3 space-y-2.5">
        <div className="flex items-start gap-3">
          <ShimmerSkeleton className="w-9 h-9 rounded-full shrink-0" />
          <div className="flex-1 space-y-2">
            <ShimmerSkeleton className="h-4 w-full" />
            <ShimmerSkeleton className="h-4 w-3/4" />
            <ShimmerSkeleton className="h-3 w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewsGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <NewsCardSkeleton key={i} />
      ))}
    </div>
  );
}

export function ChannelCardSkeleton() {
  return (
    <div className="glass-card rounded-xl overflow-hidden">
      <ShimmerSkeleton className="w-full aspect-video" />
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2">
          <ShimmerSkeleton className="w-8 h-8 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <ShimmerSkeleton className="h-3.5 w-3/4" />
            <ShimmerSkeleton className="h-3 w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-4">
      <ShimmerSkeleton className="w-full h-32 sm:h-48 rounded-xl" />
      <div className="flex items-center gap-4 px-4">
        <ShimmerSkeleton className="w-20 h-20 rounded-full" />
        <div className="flex-1 space-y-2">
          <ShimmerSkeleton className="h-5 w-40" />
          <ShimmerSkeleton className="h-4 w-24" />
        </div>
      </div>
      <div className="flex gap-6 px-4">
        <ShimmerSkeleton className="h-10 w-20" />
        <ShimmerSkeleton className="h-10 w-20" />
        <ShimmerSkeleton className="h-10 w-20" />
      </div>
    </div>
  );
}

export function NotificationSkeleton() {
  return (
    <div className="glass-card rounded-xl p-4 flex items-start gap-3">
      <ShimmerSkeleton className="w-10 h-10 rounded-full shrink-0" />
      <div className="flex-1 space-y-2">
        <ShimmerSkeleton className="h-4 w-3/4" />
        <ShimmerSkeleton className="h-3 w-full" />
        <ShimmerSkeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}

export function DetailPageSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <ShimmerSkeleton className="w-full aspect-video rounded-xl" />
      <ShimmerSkeleton className="h-6 w-3/4" />
      <div className="flex items-center gap-3">
        <ShimmerSkeleton className="w-10 h-10 rounded-full" />
        <div className="space-y-1.5 flex-1">
          <ShimmerSkeleton className="h-4 w-32" />
          <ShimmerSkeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="flex gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <ShimmerSkeleton key={i} className="h-9 w-20 rounded-full" />
        ))}
      </div>
      <ShimmerSkeleton className="h-4 w-full" />
      <ShimmerSkeleton className="h-4 w-full" />
      <ShimmerSkeleton className="h-4 w-2/3" />
    </div>
  );
}

export function ExploreSkeleton() {
  return (
    <div className="space-y-4 p-4">
      <ShimmerSkeleton className="h-11 w-full rounded-full" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <ShimmerSkeleton key={i} className="h-9 w-24 rounded-lg shrink-0" />
        ))}
      </div>
      <NewsGridSkeleton count={4} />
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="glass-card rounded-xl p-4 flex items-center gap-3">
          <ShimmerSkeleton className="w-10 h-10 rounded-lg" />
          <div className="flex-1 space-y-1.5">
            <ShimmerSkeleton className="h-4 w-32" />
            <ShimmerSkeleton className="h-3 w-48" />
          </div>
          <ShimmerSkeleton className="w-5 h-5 rounded" />
        </div>
      ))}
    </div>
  );
}
