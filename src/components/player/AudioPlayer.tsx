import { useEffect, useRef, useCallback } from "react";
import { Play, Pause, Volume2, VolumeX, SkipBack, X } from "lucide-react";
import { useAudioPlayerStore } from "@/stores/audioPlayerStore";
import { formatDuration } from "@/utils";

export function AudioPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const waveformRef = useRef<HTMLDivElement>(null);

  const {
    currentTrack,
    isPlaying,
    currentTime,
    volume,
    setAudioElement,
    setCurrentTime,
    toggle,
    seek,
    setVolume,
    stop,
  } = useAudioPlayerStore();

  // Initialize audio element
  useEffect(() => {
    if (audioRef.current) {
      setAudioElement(audioRef.current);
    }
    return () => setAudioElement(null);
  }, [setAudioElement]);

  // Handle time updates
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime * 1000);
    };

    const handleEnded = () => {
      setCurrentTime(0);
      stop();
    };

    audio.addEventListener("timeupdate", handleTimeUpdate);
    audio.addEventListener("ended", handleEnded);

    return () => {
      audio.removeEventListener("timeupdate", handleTimeUpdate);
      audio.removeEventListener("ended", handleEnded);
    };
  }, [setCurrentTime, stop]);

  // Handle waveform click for seeking
  const handleWaveformClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!waveformRef.current || !currentTrack) return;

      const rect = waveformRef.current.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const percentage = clickX / rect.width;
      const seekTime = percentage * currentTrack.durationMs;

      seek(seekTime);
    },
    [currentTrack, seek]
  );

  if (!currentTrack) {
    return null;
  }

  const progress = currentTrack.durationMs > 0
    ? (currentTime / currentTrack.durationMs) * 100
    : 0;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 shadow-lg z-50">
      <audio ref={audioRef} preload="auto" />

      <div className="flex items-center gap-4 px-4 py-3">
        {/* Track info */}
        <div className="flex-shrink-0 w-48">
          <p className="text-sm font-medium text-gray-900 truncate">
            {currentTrack.title}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {currentTrack.artist || "Unknown Artist"}
          </p>
        </div>

        {/* Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => seek(0)}
            className="p-2 text-gray-600 hover:text-gray-900 rounded-full hover:bg-gray-100"
            title="Restart"
          >
            <SkipBack className="w-4 h-4" />
          </button>

          <button
            onClick={toggle}
            className="p-2 bg-indigo-600 text-white rounded-full hover:bg-indigo-700"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5" />
            ) : (
              <Play className="w-5 h-5 ml-0.5" />
            )}
          </button>
        </div>

        {/* Time display */}
        <div className="text-xs text-gray-500 tabular-nums w-20">
          {formatDuration(currentTime)} / {formatDuration(currentTrack.durationMs)}
        </div>

        {/* Waveform / Progress bar */}
        <div
          ref={waveformRef}
          onClick={handleWaveformClick}
          className="flex-1 h-12 bg-gray-100 rounded cursor-pointer relative overflow-hidden"
        >
          {/* Progress overlay */}
          <div
            className="absolute inset-y-0 left-0 bg-indigo-100"
            style={{ width: `${progress}%` }}
          />

          {/* Waveform visualization */}
          {currentTrack.waveformData && currentTrack.waveformData.length > 0 ? (
            <div className="absolute inset-0 flex items-center justify-around px-1">
              {currentTrack.waveformData.map((value, i) => {
                const isPlayed = (i / currentTrack.waveformData!.length) * 100 < progress;
                return (
                  <div
                    key={i}
                    className={`w-1 rounded-full ${
                      isPlayed ? "bg-indigo-500" : "bg-gray-300"
                    }`}
                    style={{
                      height: `${Math.max(4, value * 100)}%`,
                    }}
                  />
                );
              })}
            </div>
          ) : (
            /* Simple progress bar fallback */
            <div className="absolute inset-0 flex items-center px-2">
              <div className="w-full h-1 bg-gray-300 rounded-full">
                <div
                  className="h-full bg-indigo-500 rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Playhead */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-indigo-600"
            style={{ left: `${progress}%` }}
          />
        </div>

        {/* Volume control */}
        <div className="flex items-center gap-2 w-32">
          <button
            onClick={() => setVolume(volume === 0 ? 1 : 0)}
            className="p-1 text-gray-600 hover:text-gray-900"
            title={volume === 0 ? "Unmute" : "Mute"}
          >
            {volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => setVolume(parseFloat(e.target.value))}
            className="flex-1 h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-indigo-600"
          />
        </div>

        {/* Close button */}
        <button
          onClick={stop}
          className="p-2 text-gray-400 hover:text-gray-600"
          title="Close player"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
