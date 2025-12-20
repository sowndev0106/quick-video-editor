import { Check, Trash2, Play } from "lucide-react";
import { convertFileSrc } from "@tauri-apps/api/core";
import { Video } from "@/types";
import { cn, formatDuration } from "@/utils";

interface VideoGalleryItemProps {
  video: Video;
  isSelected: boolean;
  viewMode: "grid" | "list";
  onSelect: () => void;
  onDelete: () => void;
  onDoubleClick?: () => void;
}

export function VideoGalleryItem({
  video,
  isSelected,
  viewMode,
  onSelect,
  onDelete,
  onDoubleClick,
}: VideoGalleryItemProps) {
  const thumbnailUrl = video.thumbnailPath ? convertFileSrc(video.thumbnailPath) : null;

  if (viewMode === "list") {
    return (
      <div
        onClick={onSelect}
        onDoubleClick={onDoubleClick}
        className={cn(
          "flex items-center gap-4 p-3 rounded-lg cursor-pointer border transition-all",
          isSelected
            ? "bg-indigo-50 border-indigo-300 ring-2 ring-indigo-500"
            : "bg-white border-gray-200 hover:bg-gray-50"
        )}
      >
        {/* Thumbnail */}
        <div className="relative w-32 h-20 bg-gray-100 rounded overflow-hidden flex-shrink-0">
          {thumbnailUrl ? (
            <img
              src={thumbnailUrl}
              alt={video.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <Play className="w-8 h-8 text-gray-400" />
            </div>
          )}
          <div className="absolute bottom-1 right-1 bg-black/75 text-white text-xs px-1 rounded">
            {formatDuration(video.durationMs)}
          </div>
        </div>

        {/* Info */}
        <div className="flex-grow min-w-0">
          <h4 className="font-medium text-gray-900 truncate">{video.name}</h4>
          <p className="text-sm text-gray-500">
            {video.width}x{video.height} | {video.fps}fps
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {isSelected && (
            <div className="w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
              <Check className="w-4 h-4 text-white" />
            </div>
          )}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <Trash2 className="w-4 h-4 text-gray-400 hover:text-red-500" />
          </button>
        </div>
      </div>
    );
  }

  // Grid view
  return (
    <div
      onClick={onSelect}
      onDoubleClick={onDoubleClick}
      className={cn(
        "relative rounded-lg overflow-hidden cursor-pointer border transition-all group",
        isSelected
          ? "ring-2 ring-indigo-500 border-indigo-300"
          : "border-gray-200 hover:border-gray-300"
      )}
    >
      {/* Thumbnail */}
      <div className="aspect-video bg-gray-100 relative">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={video.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Play className="w-12 h-12 text-gray-300" />
          </div>
        )}

        {/* Duration badge */}
        <div className="absolute bottom-2 right-2 bg-black/75 text-white text-xs px-1.5 py-0.5 rounded">
          {formatDuration(video.durationMs)}
        </div>

        {/* Selection indicator */}
        {isSelected && (
          <div className="absolute top-2 left-2 w-6 h-6 bg-indigo-600 rounded-full flex items-center justify-center">
            <Check className="w-4 h-4 text-white" />
          </div>
        )}

        {/* Hover actions */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="p-1.5 bg-white/90 rounded shadow hover:bg-white"
          >
            <Trash2 className="w-4 h-4 text-gray-600 hover:text-red-500" />
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-2 bg-white">
        <h4 className="text-sm font-medium text-gray-900 truncate">{video.name}</h4>
        <p className="text-xs text-gray-500">
          {video.width}x{video.height}
        </p>
      </div>
    </div>
  );
}
