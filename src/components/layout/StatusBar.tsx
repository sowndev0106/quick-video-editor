import { useMusicStore, useSelectionStore, useAudioPlayerStore } from "@/stores";
import { formatDuration } from "@/utils";
import { Music, CheckSquare, Clock, HardDrive, Play, Pause } from "lucide-react";

export function StatusBar() {
  const { totalCount } = useMusicStore();
  const { selectedTracks, totalDuration } = useSelectionStore();
  const { currentTrack, isPlaying } = useAudioPlayerStore();

  return (
    <footer className="h-7 bg-gray-100 border-t border-gray-200 px-4 flex items-center justify-between text-xs text-gray-600">
      {/* Left side - Library stats */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5" />
          <span>{totalCount} tracks in library</span>
        </div>
        <div className="flex items-center gap-1.5">
          <CheckSquare className="w-3.5 h-3.5" />
          <span>{selectedTracks.length} selected</span>
        </div>
        {selectedTracks.length > 0 && (
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatDuration(totalDuration)}</span>
          </div>
        )}
      </div>

      {/* Center - Now playing */}
      {currentTrack && (
        <div className="flex items-center gap-2 text-gray-700">
          {isPlaying ? (
            <Play className="w-3.5 h-3.5 text-indigo-600" />
          ) : (
            <Pause className="w-3.5 h-3.5 text-gray-400" />
          )}
          <span className="truncate max-w-xs">
            {currentTrack.title || "Unknown"} - {currentTrack.artist || "Unknown Artist"}
          </span>
        </div>
      )}

      {/* Right side - App info */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <HardDrive className="w-3.5 h-3.5" />
          <span>v0.1.0</span>
        </div>
      </div>
    </footer>
  );
}
