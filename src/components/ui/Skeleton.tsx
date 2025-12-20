import { cn } from "@/utils";

interface SkeletonProps {
  className?: string;
  variant?: "text" | "circular" | "rectangular";
  width?: number | string;
  height?: number | string;
  animation?: "pulse" | "shimmer" | "none";
}

export function Skeleton({
  className,
  variant = "text",
  width,
  height,
  animation = "pulse",
}: SkeletonProps) {
  const variantClasses = {
    text: "rounded",
    circular: "rounded-full",
    rectangular: "rounded-lg",
  };

  const animationClasses = {
    pulse: "animate-pulse",
    shimmer: "skeleton-shimmer",
    none: "",
  };

  return (
    <div
      className={cn(
        "bg-gray-200",
        variantClasses[variant],
        animationClasses[animation],
        className
      )}
      style={{
        width: width,
        height: height,
      }}
    />
  );
}

// Preset skeleton components
export function SkeletonText({ lines = 1, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={i}
          variant="text"
          height={16}
          className={i === lines - 1 ? "w-3/4" : "w-full"}
        />
      ))}
    </div>
  );
}

export function SkeletonAvatar({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <Skeleton
      variant="circular"
      width={size}
      height={size}
      className={className}
    />
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className={cn("p-4 bg-white rounded-lg border border-gray-200", className)}>
      <Skeleton variant="rectangular" height={120} className="mb-4" />
      <SkeletonText lines={2} />
    </div>
  );
}

// Music item skeleton
export function MusicItemSkeleton({ viewMode = "list" }: { viewMode?: "list" | "grid" }) {
  if (viewMode === "grid") {
    return (
      <div className="p-4 rounded-lg border-2 border-gray-200 bg-white">
        <Skeleton variant="circular" width={48} height={48} className="mx-auto mb-3" />
        <Skeleton variant="text" height={18} className="w-3/4 mx-auto mb-2" />
        <Skeleton variant="text" height={14} className="w-1/2 mx-auto mb-2" />
        <Skeleton variant="text" height={12} className="w-1/3 mx-auto" />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-white border border-gray-200">
      <Skeleton variant="rectangular" width={16} height={16} />
      <Skeleton variant="circular" width={40} height={40} />
      <div className="flex-1 min-w-0">
        <Skeleton variant="text" height={16} className="w-3/4 mb-1" />
        <Skeleton variant="text" height={14} className="w-1/2" />
      </div>
      <Skeleton variant="text" width={50} height={14} />
    </div>
  );
}

// Video item skeleton
export function VideoItemSkeleton() {
  return (
    <div className="rounded-lg overflow-hidden border border-gray-200 bg-white">
      <Skeleton variant="rectangular" className="aspect-video" />
      <div className="p-3">
        <Skeleton variant="text" height={16} className="w-3/4 mb-2" />
        <div className="flex gap-2">
          <Skeleton variant="text" width={60} height={12} />
          <Skeleton variant="text" width={80} height={12} />
        </div>
      </div>
    </div>
  );
}

// Gallery skeleton
export function GallerySkeleton({
  count = 8,
  type = "video",
}: {
  count?: number;
  type?: "video" | "music-list" | "music-grid";
}) {
  if (type === "music-list") {
    return (
      <div className="space-y-2">
        {Array.from({ length: count }).map((_, i) => (
          <MusicItemSkeleton key={i} viewMode="list" />
        ))}
      </div>
    );
  }

  if (type === "music-grid") {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {Array.from({ length: count }).map((_, i) => (
          <MusicItemSkeleton key={i} viewMode="grid" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <VideoItemSkeleton key={i} />
      ))}
    </div>
  );
}

// Sidebar item skeleton
export function SidebarItemSkeleton() {
  return (
    <div className="flex items-center gap-2 px-4 py-2">
      <Skeleton variant="rectangular" width={16} height={16} />
      <Skeleton variant="text" width={24} height={14} />
      <div className="flex-1 min-w-0">
        <Skeleton variant="text" height={14} className="w-3/4 mb-1" />
        <Skeleton variant="text" height={12} className="w-1/2" />
      </div>
      <Skeleton variant="text" width={40} height={12} />
    </div>
  );
}
