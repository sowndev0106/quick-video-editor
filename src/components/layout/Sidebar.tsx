import { useState, useRef } from "react";
import { X, GripVertical } from "lucide-react";
import { useSelectionStore, useMusicStore } from "@/stores";
import { Button } from "@/components/ui";
import { formatDuration, cn } from "@/utils";

export function Sidebar() {
  const { selectedTracks, removeTrack, clearTracks, getTotalDuration, reorderTracks } = useSelectionStore();
  const totalDuration = getTotalDuration();

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const dragNodeRef = useRef<HTMLLIElement | null>(null);

  const handleDragStart = (e: React.DragEvent<HTMLLIElement>, index: number) => {
    setDraggedIndex(index);
    dragNodeRef.current = e.currentTarget;
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", String(index));
    // Add a slight delay to apply drag styling
    setTimeout(() => {
      if (dragNodeRef.current) {
        dragNodeRef.current.style.opacity = "0.5";
      }
    }, 0);
  };

  const handleDragEnd = () => {
    if (dragNodeRef.current) {
      dragNodeRef.current.style.opacity = "1";
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
    dragNodeRef.current = null;
  };

  const handleDragOver = (e: React.DragEvent<HTMLLIElement>, index: number) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (draggedIndex !== null && draggedIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = () => {
    setDragOverIndex(null);
  };

  const handleDrop = (e: React.DragEvent<HTMLLIElement>, toIndex: number) => {
    e.preventDefault();
    const fromIndex = draggedIndex;
    if (fromIndex !== null && fromIndex !== toIndex) {
      reorderTracks(fromIndex, toIndex);
    }
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  return (
    <aside className="w-80 bg-white border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Selected Songs</h2>
          {selectedTracks.length > 0 && (
            <Button variant="ghost" size="sm" onClick={clearTracks}>
              Clear
            </Button>
          )}
        </div>
        <div className="mt-1 text-sm text-gray-500">
          {selectedTracks.length} songs &middot; {formatDuration(totalDuration)}
        </div>
      </div>

      {/* Track list */}
      <div className="flex-1 overflow-auto">
        {selectedTracks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-gray-400 p-4">
            <p className="text-center">No songs selected</p>
            <p className="text-sm text-center mt-1">
              Select songs from the music gallery to add them here
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {selectedTracks.map((track, index) => (
              <li
                key={track.id}
                draggable
                onDragStart={(e) => handleDragStart(e, index)}
                onDragEnd={handleDragEnd}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragLeave={handleDragLeave}
                onDrop={(e) => handleDrop(e, index)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 hover:bg-gray-50 group cursor-grab active:cursor-grabbing transition-colors",
                  dragOverIndex === index && draggedIndex !== null && draggedIndex < index && "border-b-2 border-indigo-500",
                  dragOverIndex === index && draggedIndex !== null && draggedIndex > index && "border-t-2 border-indigo-500",
                  draggedIndex === index && "bg-indigo-50"
                )}
              >
                <GripVertical className="w-4 h-4 text-gray-300 flex-shrink-0" />
                <span className="w-6 text-sm text-gray-400">{index + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{track.title}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {track.artist || "Unknown Artist"}
                  </p>
                </div>
                <span className="text-xs text-gray-400 tabular-nums">
                  {formatDuration(track.durationMs)}
                </span>
                <button
                  onClick={() => removeTrack(track.id)}
                  className="p-1 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer with random picker */}
      <div className="px-4 py-3 border-t border-gray-200">
        <RandomPicker />
      </div>
    </aside>
  );
}

function RandomPicker() {
  const { filters } = useMusicStore();
  const { selectedTracks, addTracks, clearTracks } = useSelectionStore();
  const [customCount, setCustomCount] = useState("");
  const [lastRandomCount, setLastRandomCount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleRandom = async (count: number) => {
    setIsLoading(true);
    try {
      setLastRandomCount(count);
      // Get random tracks from service directly and add to selection store
      const { musicService } = await import("@/services");
      const randomTracks = await musicService.getRandom({
        count,
        categoryIds: filters.categoryIds.length > 0 ? filters.categoryIds : undefined,
        excludeIds: selectedTracks.map(t => t.id),
      });
      if (randomTracks.length > 0) {
        addTracks(randomTracks);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCustomRandom = async () => {
    const count = parseInt(customCount, 10);
    if (count > 0) {
      await handleRandom(count);
    }
  };

  const handleReRandom = async () => {
    if (lastRandomCount === null) return;
    clearTracks();
    await handleRandom(lastRandomCount);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <span className="text-sm text-gray-600">Random:</span>
        {[5, 10, 20].map((count) => (
          <Button
            key={count}
            variant="secondary"
            size="sm"
            onClick={() => handleRandom(count)}
            disabled={isLoading}
          >
            {count}
          </Button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          min={1}
          value={customCount}
          onChange={(e) => setCustomCount(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCustomRandom()}
          placeholder="Custom"
          className="w-20 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-indigo-500"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCustomRandom}
          disabled={isLoading || !customCount || parseInt(customCount, 10) <= 0}
        >
          Pick
        </Button>
        {selectedTracks.length > 0 && lastRandomCount !== null && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReRandom}
            disabled={isLoading}
            title="Re-randomize with same count"
          >
            Re-random
          </Button>
        )}
      </div>
    </div>
  );
}
