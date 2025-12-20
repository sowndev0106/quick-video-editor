import { useState, useCallback, useEffect } from "react";
import { Play, RefreshCw, X, AlertCircle, Loader2, Eye, Clock } from "lucide-react";
import { Button } from "@/components/ui";
import { VideoPlayer } from "@/components/player";
import { PreviewTimeline } from "./PreviewTimeline";
import { usePreviewStore, useVideoStore, useSelectionStore } from "@/stores";
import type { PreviewSettings } from "@/types";
import { formatDuration, cn } from "@/utils";

const DURATION_OPTIONS = [
  { value: 30_000, label: "30 seconds" },
  { value: 60_000, label: "1 minute" },
  { value: 120_000, label: "2 minutes" },
  { value: 300_000, label: "5 minutes" },
  { value: 600_000, label: "10 minutes" },
  { value: 0, label: "Full length" },
];

interface PreviewPanelProps {
  settings: {
    introPosition: "Start" | "AtTime" | "End";
    introTimeMs: number | null;
    loopMode: "Auto" | "Fixed";
    loopCount: number | null;
    aspectRatioHandling: "Crop" | "Letterbox" | "BlurBackground";
  };
  className?: string;
}

export function PreviewPanel({ settings, className }: PreviewPanelProps) {
  const { selectedVideoId, selectedIntroId } = useVideoStore();
  const { selectedTracks } = useSelectionStore();
  const {
    status,
    progress,
    currentStep,
    error,
    previewPath,
    timeline,
    generatePreview,
    cancelPreview,
    getTimeline,
    clearPreview,
  } = usePreviewStore();

  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [isLoadingTimeline, setIsLoadingTimeline] = useState(false);
  const [maxDurationMs, setMaxDurationMs] = useState(300_000); // Default 5 minutes

  // Build preview settings from current selections
  const buildPreviewSettings = useCallback((): PreviewSettings | null => {
    if (!selectedVideoId || selectedTracks.length === 0) {
      return null;
    }

    return {
      videoId: selectedVideoId,
      introId: selectedIntroId || null,
      musicIds: selectedTracks.map((t) => t.id),
      introPosition: settings.introPosition === "End" ? "Start" : settings.introPosition,
      introTimeMs: settings.introTimeMs,
      loopMode: settings.loopMode,
      loopCount: settings.loopCount,
      aspectRatioHandling: settings.aspectRatioHandling,
      // 0 means no limit - use a very large value (24 hours in ms)
      maxDurationMs: maxDurationMs > 0 ? maxDurationMs : 86_400_000,
    };
  }, [selectedVideoId, selectedIntroId, selectedTracks, settings, maxDurationMs]);

  // Load timeline when selections change
  useEffect(() => {
    const loadTimeline = async () => {
      const previewSettings = buildPreviewSettings();
      if (!previewSettings) {
        return;
      }

      setIsLoadingTimeline(true);
      try {
        await getTimeline(previewSettings);
      } catch (err) {
        console.error("Failed to load timeline:", err);
      } finally {
        setIsLoadingTimeline(false);
      }
    };

    loadTimeline();
  }, [buildPreviewSettings, getTimeline]);

  // Clear preview when selections change significantly
  useEffect(() => {
    clearPreview();
  }, [selectedVideoId, selectedIntroId, selectedTracks.length, clearPreview]);

  const handleGeneratePreview = async () => {
    const previewSettings = buildPreviewSettings();
    if (!previewSettings) {
      return;
    }

    try {
      await generatePreview(previewSettings);
    } catch (err) {
      console.error("Failed to generate preview:", err);
    }
  };

  const handleTimeUpdate = useCallback((time: number) => {
    setCurrentTimeMs(time);
  }, []);

  const canGeneratePreview = selectedVideoId && selectedTracks.length > 0;
  const isGenerating = status === "generating";
  const isReady = status === "ready" && previewPath;

  return (
    <div className={cn("space-y-4", className)}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700 flex items-center gap-2">
          <Eye className="w-4 h-4" />
          Preview
        </h3>
        {isReady && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => clearPreview()}
          >
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {/* Preview Content */}
      <div className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
        {/* Video Preview Area */}
        <div className="relative aspect-video bg-gray-900">
          {isReady && previewPath ? (
            <VideoPlayer
              src={previewPath}
              className="w-full h-full"
              onTimeUpdate={handleTimeUpdate}
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
              {isGenerating ? (
                <>
                  <Loader2 className="w-10 h-10 animate-spin mb-3" />
                  <p className="text-sm">{currentStep}</p>
                  <div className="w-48 mt-3">
                    <div className="bg-gray-700 rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-indigo-500 h-full transition-all duration-300"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                    <p className="text-xs text-center mt-1">{progress.toFixed(1)}%</p>
                  </div>
                </>
              ) : error ? (
                <>
                  <AlertCircle className="w-10 h-10 text-red-400 mb-3" />
                  <p className="text-sm text-red-400">{error}</p>
                </>
              ) : !canGeneratePreview ? (
                <>
                  <AlertCircle className="w-10 h-10 mb-3" />
                  <p className="text-sm">Select video and music to preview</p>
                </>
              ) : (
                <>
                  <Play className="w-10 h-10 mb-3" />
                  <p className="text-sm">Generate preview to see result</p>
                </>
              )}
            </div>
          )}
        </div>

        {/* Timeline */}
        {timeline && (
          <div className="p-4 border-t border-gray-200">
            <PreviewTimeline
              timeline={timeline}
              currentTimeMs={currentTimeMs}
            />
          </div>
        )}

        {/* Loading timeline indicator */}
        {isLoadingTimeline && !timeline && (
          <div className="p-4 border-t border-gray-200 flex items-center justify-center text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin mr-2" />
            <span className="text-sm">Loading timeline...</span>
          </div>
        )}
      </div>

      {/* Duration Selector and Generate/Cancel Button */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-500" />
            <select
              value={maxDurationMs}
              onChange={(e) => setMaxDurationMs(Number(e.target.value))}
              className="text-sm px-2 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
              disabled={isGenerating}
            >
              {DURATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          {timeline && (
            <span className="text-sm text-gray-500">
              Result: {formatDuration(timeline.totalDurationMs)}
            </span>
          )}
        </div>

        {isGenerating ? (
          <Button
            variant="secondary"
            onClick={cancelPreview}
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
        ) : (
          <Button
            onClick={handleGeneratePreview}
            disabled={!canGeneratePreview}
          >
            {isReady ? (
              <>
                <RefreshCw className="w-4 h-4 mr-2" />
                Regenerate
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                Generate Preview
              </>
            )}
          </Button>
        )}
      </div>

      {/* Info */}
      <p className="text-xs text-gray-400">
        Preview renders at 480p for faster generation. Select duration limit above or choose "Full length" for complete preview.
      </p>
    </div>
  );
}
