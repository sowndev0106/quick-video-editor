import { memo } from "react";
import { Play, Pause, ListPlus, ListMinus, Tag, Trash2 } from "lucide-react";
import { MusicTrack } from "@/types";
import { CategoryChip } from "@/components/category/CategoryChip";
import { ContextMenu } from "@/components/ui";
import { formatDuration, formatFileSize, getFileExtension } from "@/utils";
import { cn } from "@/utils";

interface MusicGalleryItemProps {
  track: MusicTrack;
  isSelected: boolean;
  isPlaying: boolean;
  viewMode: "grid" | "list";
  onSelect: (e: React.MouseEvent) => void;
  onPlay: () => void;
  onAddToSelection?: () => void;
  onRemoveFromSelection?: () => void;
  onAssignCategories?: () => void;
  onDelete?: () => void;
}

export const MusicGalleryItem = memo(function MusicGalleryItem({
  track,
  isSelected,
  isPlaying,
  viewMode,
  onSelect,
  onPlay,
  onAddToSelection,
  onRemoveFromSelection,
  onAssignCategories,
  onDelete,
}: MusicGalleryItemProps) {
  const contextMenuItems = [
    ...(isSelected && onRemoveFromSelection
      ? [
          {
            label: "Remove from selection",
            icon: <ListMinus className="w-4 h-4" />,
            onClick: onRemoveFromSelection,
          },
        ]
      : onAddToSelection
      ? [
          {
            label: "Add to selection",
            icon: <ListPlus className="w-4 h-4" />,
            onClick: onAddToSelection,
          },
        ]
      : []),
    ...(onAssignCategories
      ? [
          {
            label: "Assign categories",
            icon: <Tag className="w-4 h-4" />,
            onClick: onAssignCategories,
          },
        ]
      : []),
    ...(onDelete
      ? [
          { separator: true, label: "", onClick: () => {} },
          {
            label: "Delete track",
            icon: <Trash2 className="w-4 h-4" />,
            onClick: onDelete,
            danger: true,
          },
        ]
      : []),
  ];

  if (viewMode === "grid") {
    return (
      <ContextMenu items={contextMenuItems}>
        <div
          className={cn(
            "p-4 rounded-lg border-2 cursor-pointer transition-all",
            isSelected
              ? "border-indigo-500 bg-indigo-50"
              : "border-gray-200 bg-white hover:border-gray-300"
          )}
          onClick={(e) => onSelect(e)}
        >
          {/* Play button */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onPlay();
            }}
            className={cn(
              "w-12 h-12 mx-auto mb-3 flex items-center justify-center rounded-full transition-colors",
              isPlaying
                ? "bg-indigo-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:text-indigo-600"
            )}
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          {/* Track info */}
          <h3 className="font-medium text-gray-900 text-center truncate" title={track.title}>
            {track.title}
          </h3>
          <p className="text-sm text-gray-500 text-center truncate">
            {track.artist || "Unknown Artist"}
          </p>
          <div className="flex items-center justify-center gap-2 mt-1">
            <span className="text-xs text-gray-400">
              {formatDuration(track.durationMs)}
            </span>
            <span className="text-xs text-gray-300">•</span>
            <span className="text-xs text-gray-400">
              {getFileExtension(track.filePath)}
            </span>
            <span className="text-xs text-gray-300">•</span>
            <span className="text-xs text-gray-400">
              {formatFileSize(track.fileSize)}
            </span>
          </div>

          {/* Categories */}
          {track.categories.length > 0 && (
            <div className="flex gap-1 mt-2 justify-center flex-wrap">
              {track.categories.slice(0, 2).map((category) => (
                <CategoryChip key={category.id} category={category} size="sm" />
              ))}
              {track.categories.length > 2 && (
                <span className="text-xs text-gray-400">+{track.categories.length - 2}</span>
              )}
            </div>
          )}
        </div>
      </ContextMenu>
    );
  }

  // List view
  return (
    <ContextMenu items={contextMenuItems}>
      <div
        className={cn(
          "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
          isSelected
            ? "bg-indigo-50 border border-indigo-200"
            : "bg-white border border-gray-200 hover:border-gray-300"
        )}
        onClick={(e) => onSelect(e)}
      >
        {/* Checkbox */}
        <input
          type="checkbox"
          checked={isSelected}
          onChange={(e) => onSelect(e as unknown as React.MouseEvent)}
          onClick={(e) => e.stopPropagation()}
          className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
        />

        {/* Play button */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onPlay();
          }}
          className={cn(
            "w-10 h-10 flex items-center justify-center rounded-full flex-shrink-0 transition-colors",
            isPlaying
              ? "bg-indigo-600 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-indigo-100 hover:text-indigo-600"
          )}
        >
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
        </button>

        {/* Track info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-gray-900 truncate">{track.title}</h3>
          <p className="text-sm text-gray-500 truncate">{track.artist || "Unknown Artist"}</p>

          {/* Categories */}
          {track.categories.length > 0 && (
            <div className="flex gap-1 mt-1 flex-wrap">
              {track.categories.map((category) => (
                <CategoryChip key={category.id} category={category} size="sm" />
              ))}
            </div>
          )}
        </div>

        {/* File info and Duration */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded">
            {getFileExtension(track.filePath)}
          </span>
          <span className="text-xs text-gray-400">
            {formatFileSize(track.fileSize)}
          </span>
          <span className="text-sm text-gray-500 tabular-nums">
            {formatDuration(track.durationMs)}
          </span>
        </div>
      </div>
    </ContextMenu>
  );
});
