import { Category, CategoryWithCount } from "@/types";
import { cn } from "@/utils";

interface CategoryChipProps {
  category: Category | CategoryWithCount;
  size?: "sm" | "md";
  isActive?: boolean;
  onClick?: () => void;
  showCount?: boolean;
}

export function CategoryChip({
  category,
  size = "md",
  isActive = false,
  onClick,
  showCount = false,
}: CategoryChipProps) {
  const count = "trackCount" in category ? category.trackCount : undefined;

  return (
    <span
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-medium transition-colors",
        size === "sm" ? "px-2 py-0.5 text-xs" : "px-3 py-1 text-sm",
        onClick && "cursor-pointer hover:opacity-80",
        isActive ? "ring-2 ring-offset-1" : ""
      )}
      style={{
        backgroundColor: `${category.color}20`,
        color: category.color,
        ...(isActive && { ringColor: category.color }),
      }}
    >
      <span
        className="w-2 h-2 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      {category.name}
      {showCount && count !== undefined && (
        <span className="text-xs opacity-70">({count})</span>
      )}
    </span>
  );
}
