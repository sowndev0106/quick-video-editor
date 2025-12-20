import { useMemo } from "react";
import { Film, Music, Video } from "lucide-react";
import type { TimelineInfo } from "@/types";
import { formatDuration, cn } from "@/utils";

interface PreviewTimelineProps {
  timeline: TimelineInfo;
  currentTimeMs?: number;
  className?: string;
}

// Color palette for music tracks
const TRACK_COLORS = [
  "bg-emerald-500",
  "bg-blue-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-orange-500",
  "bg-cyan-500",
  "bg-rose-500",
  "bg-indigo-500",
];

export function PreviewTimeline({
  timeline,
  currentTimeMs = 0,
  className,
}: PreviewTimelineProps) {
  const { totalDurationMs, videoDurationMs, videoLoopCount, introStartMs, introEndMs, musicSegments } = timeline;

  // Calculate percentage positions
  const getPercent = (ms: number) => (ms / totalDurationMs) * 100;

  // Current time indicator position
  const currentPercent = getPercent(Math.min(currentTimeMs, totalDurationMs));

  // Calculate intro position and width
  const introStyle = useMemo(() => {
    if (introStartMs === null || introEndMs === null) return null;
    return {
      left: `${getPercent(introStartMs)}%`,
      width: `${getPercent(introEndMs - introStartMs)}%`,
    };
  }, [introStartMs, introEndMs, totalDurationMs]);

  // Calculate video loop markers
  const videoLoopMarkers = useMemo(() => {
    const markers: number[] = [];
    for (let i = 1; i < videoLoopCount; i++) {
      markers.push(getPercent(i * videoDurationMs));
    }
    return markers;
  }, [videoLoopCount, videoDurationMs, totalDurationMs]);

  return (
    <div className={cn("space-y-3", className)}>
      {/* Timeline Header */}
      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>Timeline Preview</span>
        <span className="tabular-nums">{formatDuration(totalDurationMs)}</span>
      </div>

      {/* Video Track */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Video className="w-3 h-3" />
          <span>Video (loops {videoLoopCount}x)</span>
        </div>
        <div className="relative h-6 bg-gray-200 rounded overflow-hidden">
          {/* Video bar */}
          <div className="absolute inset-0 bg-indigo-400" />
          {/* Loop markers */}
          {videoLoopMarkers.map((percent, idx) => (
            <div
              key={idx}
              className="absolute top-0 bottom-0 w-0.5 bg-indigo-700/50"
              style={{ left: `${percent}%` }}
            />
          ))}
          {/* Current time indicator */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-sm z-10 transition-[left] duration-100"
            style={{ left: `${currentPercent}%` }}
          />
        </div>
      </div>

      {/* Intro Track (if exists) */}
      {introStyle && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Film className="w-3 h-3" />
            <span>Intro Overlay</span>
          </div>
          <div className="relative h-6 bg-gray-100 rounded overflow-hidden">
            {/* Intro bar */}
            <div
              className="absolute top-0 bottom-0 bg-amber-400 rounded border-2 border-amber-500"
              style={introStyle}
            />
            {/* Current time indicator */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-gray-400 z-10 transition-[left] duration-100"
              style={{ left: `${currentPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Music Track */}
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <Music className="w-3 h-3" />
          <span>Music ({musicSegments.length} tracks)</span>
        </div>
        <div className="relative h-8 bg-gray-100 rounded overflow-hidden">
          {/* Music segments */}
          {musicSegments.map((segment, idx) => {
            const leftPercent = getPercent(segment.startMs);
            const widthPercent = getPercent(segment.durationMs);
            const colorClass = TRACK_COLORS[idx % TRACK_COLORS.length];

            return (
              <div
                key={segment.trackId}
                className={cn(
                  "absolute top-0.5 bottom-0.5 rounded-sm flex items-center px-1 overflow-hidden",
                  colorClass
                )}
                style={{
                  left: `${leftPercent}%`,
                  width: `${widthPercent}%`,
                }}
                title={`${segment.trackName} (${formatDuration(segment.durationMs)})`}
              >
                <span className="text-[10px] text-white font-medium truncate">
                  {segment.trackName}
                </span>
              </div>
            );
          })}
          {/* Current time indicator */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-gray-600 z-10 transition-[left] duration-100"
            style={{ left: `${currentPercent}%` }}
          />
        </div>
      </div>

      {/* Time markers */}
      <div className="relative h-4">
        {/* Start */}
        <span className="absolute left-0 text-[10px] text-gray-400">0:00</span>
        {/* Quarter markers */}
        <span
          className="absolute text-[10px] text-gray-400 -translate-x-1/2"
          style={{ left: "25%" }}
        >
          {formatDuration(totalDurationMs * 0.25)}
        </span>
        <span
          className="absolute text-[10px] text-gray-400 -translate-x-1/2"
          style={{ left: "50%" }}
        >
          {formatDuration(totalDurationMs * 0.5)}
        </span>
        <span
          className="absolute text-[10px] text-gray-400 -translate-x-1/2"
          style={{ left: "75%" }}
        >
          {formatDuration(totalDurationMs * 0.75)}
        </span>
        {/* End */}
        <span className="absolute right-0 text-[10px] text-gray-400">
          {formatDuration(totalDurationMs)}
        </span>
      </div>
    </div>
  );
}
