import { cn } from "@/utils";

interface SpinnerProps {
  size?: "sm" | "md" | "lg" | "xl";
  color?: "indigo" | "white" | "gray";
  className?: string;
}

export function Spinner({ size = "md", color = "indigo", className }: SpinnerProps) {
  const sizeClasses = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-12 h-12",
  };

  const colorClasses = {
    indigo: "border-indigo-600",
    white: "border-white",
    gray: "border-gray-600",
  };

  return (
    <div
      className={cn(
        "animate-spin rounded-full border-2 border-t-transparent",
        sizeClasses[size],
        colorClasses[color],
        className
      )}
    />
  );
}

interface LoadingOverlayProps {
  message?: string;
  className?: string;
}

export function LoadingOverlay({ message, className }: LoadingOverlayProps) {
  return (
    <div
      className={cn(
        "absolute inset-0 bg-white/80 flex flex-col items-center justify-center z-50",
        className
      )}
    >
      <Spinner size="lg" />
      {message && <p className="mt-3 text-sm text-gray-600">{message}</p>}
    </div>
  );
}
