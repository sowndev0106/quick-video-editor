import { useState, useEffect, useRef } from "react";
import { cn } from "@/utils";

interface LazyImageProps {
  src: string;
  alt: string;
  className?: string;
  placeholderClassName?: string;
  onLoad?: () => void;
  onError?: () => void;
  fallback?: React.ReactNode;
}

export function LazyImage({
  src,
  alt,
  className = "",
  placeholderClassName = "",
  onLoad,
  onError,
  fallback,
}: LazyImageProps) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [isInView, setIsInView] = useState(false);
  const imgRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsInView(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: "50px",
        threshold: 0.01,
      }
    );

    if (imgRef.current) {
      observer.observe(imgRef.current);
    }

    return () => observer.disconnect();
  }, []);

  const handleLoad = () => {
    setIsLoaded(true);
    onLoad?.();
  };

  const handleError = () => {
    setHasError(true);
    onError?.();
  };

  if (hasError && fallback) {
    return <>{fallback}</>;
  }

  return (
    <div ref={imgRef} className={cn("relative", className)}>
      {/* Placeholder skeleton */}
      {!isLoaded && (
        <div
          className={cn(
            "absolute inset-0 bg-gray-200 animate-pulse",
            placeholderClassName
          )}
          aria-hidden="true"
        />
      )}

      {/* Actual image - only load when in view */}
      {isInView && (
        <img
          src={src}
          alt={alt}
          className={cn(
            "transition-opacity duration-300",
            isLoaded ? "opacity-100" : "opacity-0",
            className
          )}
          onLoad={handleLoad}
          onError={handleError}
          loading="lazy"
        />
      )}
    </div>
  );
}

// Thumbnail-specific lazy image with aspect ratio
interface LazyThumbnailProps extends Omit<LazyImageProps, "className"> {
  aspectRatio?: "video" | "square" | "portrait";
  objectFit?: "cover" | "contain";
}

export function LazyThumbnail({
  aspectRatio = "video",
  objectFit = "cover",
  ...props
}: LazyThumbnailProps) {
  const aspectClass = {
    video: "aspect-video",
    square: "aspect-square",
    portrait: "aspect-[3/4]",
  }[aspectRatio];

  const fitClass = objectFit === "cover" ? "object-cover" : "object-contain";

  return (
    <LazyImage
      {...props}
      className={cn("w-full h-full", fitClass)}
      placeholderClassName={cn(aspectClass, "rounded")}
    />
  );
}
