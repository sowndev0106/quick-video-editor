import { useMemo } from "react";
import { Clock, Play, FastForward } from "lucide-react";
import { cn } from "@/utils";
import { formatDuration } from "@/utils";
import type { IntroPosition } from "@/types";

interface IntroPositionSelectorProps {
  position: IntroPosition;
  timeMs: number | null;
  videoDurationMs: number;
  introDurationMs?: number;
  onChange: (position: IntroPosition, timeMs: number | null) => void;
  disabled?: boolean;
}

export function IntroPositionSelector({
  position,
  timeMs,
  videoDurationMs,
  introDurationMs = 0,
  onChange,
  disabled = false,
}: IntroPositionSelectorProps) {
  const maxTimeMs = useMemo(() => {
    // Allow positioning up to video duration minus intro duration
    return Math.max(0, videoDurationMs - introDurationMs);
  }, [videoDurationMs, introDurationMs]);

  const handlePositionChange = (newPosition: IntroPosition) => {
    if (newPosition === "AtTime") {
      // Default to start when switching to custom time
      onChange(newPosition, 0);
    } else {
      onChange(newPosition, null);
    }
  };

  const handleTimeChange = (value: number) => {
    // Clamp value to valid range
    const clampedValue = Math.min(maxTimeMs, Math.max(0, value));
    onChange("AtTime", clampedValue);
  };

  const positionOptions = [
    {
      value: "Start" as IntroPosition,
      label: "At Start",
      icon: Play,
      description: "Intro appears at the beginning",
    },
    {
      value: "AtTime" as IntroPosition,
      label: "At Specific Time",
      icon: Clock,
      description: "Intro appears at a custom time",
    },
    {
      value: "End" as IntroPosition,
      label: "At End",
      icon: FastForward,
      description: "Intro appears at the end",
    },
  ];

  return (
    <div className="space-y-4">
      <label className="block text-sm font-medium text-gray-700">
        Intro Position
      </label>

      {/* Position Options */}
      <div className="grid grid-cols-3 gap-2">
        {positionOptions.map((option) => {
          const Icon = option.icon;
          const isSelected = position === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() => handlePositionChange(option.value)}
              disabled={disabled}
              className={cn(
                "flex flex-col items-center gap-1 p-3 rounded-lg border-2 transition-colors",
                isSelected
                  ? "border-indigo-500 bg-indigo-50"
                  : "border-gray-200 hover:border-gray-300",
                disabled && "opacity-50 cursor-not-allowed"
              )}
            >
              <Icon
                className={cn(
                  "w-5 h-5",
                  isSelected ? "text-indigo-600" : "text-gray-500"
                )}
              />
              <span
                className={cn(
                  "text-sm font-medium",
                  isSelected ? "text-indigo-700" : "text-gray-700"
                )}
              >
                {option.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custom Time Input */}
      {position === "AtTime" && (
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Time Position</span>
            <span className="text-sm font-medium text-gray-700">
              {formatDuration(timeMs || 0)} / {formatDuration(videoDurationMs)}
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={maxTimeMs}
            step={100}
            value={timeMs || 0}
            onChange={(e) => handleTimeChange(Number(e.target.value))}
            disabled={disabled}
            className={cn(
              "w-full h-2 rounded-full appearance-none cursor-pointer",
              "bg-gray-200",
              "[&::-webkit-slider-thumb]:appearance-none",
              "[&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4",
              "[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-indigo-600",
              "[&::-webkit-slider-thumb]:cursor-pointer",
              "[&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4",
              "[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-indigo-600",
              "[&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:cursor-pointer",
              disabled && "opacity-50 cursor-not-allowed"
            )}
            style={{
              background: `linear-gradient(to right, #4f46e5 ${((timeMs || 0) / maxTimeMs) * 100}%, #e5e7eb ${((timeMs || 0) / maxTimeMs) * 100}%)`,
            }}
          />

          {/* Quick position buttons */}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => handleTimeChange(0)}
              disabled={disabled}
              className="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
            >
              0:00
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange(Math.floor(maxTimeMs / 4))}
              disabled={disabled}
              className="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
            >
              25%
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange(Math.floor(maxTimeMs / 2))}
              disabled={disabled}
              className="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
            >
              50%
            </button>
            <button
              type="button"
              onClick={() => handleTimeChange(Math.floor(maxTimeMs * 3 / 4))}
              disabled={disabled}
              className="px-2 py-1 text-xs text-gray-600 bg-gray-100 rounded hover:bg-gray-200 transition-colors"
            >
              75%
            </button>
          </div>
        </div>
      )}

      {/* Position info */}
      {position === "End" && introDurationMs > 0 && videoDurationMs > 0 && (
        <p className="text-xs text-gray-500">
          Intro will start at {formatDuration(videoDurationMs - introDurationMs)}
        </p>
      )}
    </div>
  );
}
