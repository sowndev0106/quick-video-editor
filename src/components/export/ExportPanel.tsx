import { useState, useEffect } from "react";
import { save } from "@tauri-apps/plugin-dialog";
import { listen } from "@tauri-apps/api/event";
import toast from "react-hot-toast";
import {
  Download,
  Film,
  Music,
  Video,
  AlertCircle,
  X,
  Settings,
  FolderOpen,
  Eye,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useVideoStore, useSelectionStore } from "@/stores";
import { Button, Modal } from "@/components/ui";
import { IntroPositionSelector } from "./IntroPositionSelector";
import { PreviewPanel } from "@/components/preview";
import type { ExportSettings, Resolution, AspectRatioHandling, ExportProgress } from "@/types";
import { formatDuration, formatFileSize } from "@/utils";
import { invoke } from "@tauri-apps/api/core";

const RESOLUTIONS: { value: Resolution; label: string; dimensions: string }[] = [
  { value: "P480", label: "480p", dimensions: "854x480" },
  { value: "P720", label: "720p (HD)", dimensions: "1280x720" },
  { value: "P1080", label: "1080p (Full HD)", dimensions: "1920x1080" },
  { value: "P1440", label: "1440p (2K)", dimensions: "2560x1440" },
  { value: "P4K", label: "4K (Ultra HD)", dimensions: "3840x2160" },
];

const ASPECT_RATIO_OPTIONS: { value: AspectRatioHandling; label: string; description: string }[] = [
  { value: "Crop", label: "Crop", description: "Crop edges to fit" },
  { value: "Letterbox", label: "Letterbox", description: "Add black bars" },
  { value: "BlurBackground", label: "Blur Background", description: "Fill with blurred video" },
];

const FPS_OPTIONS = [24, 30, 60];

export function ExportPanel() {
  const { videos, intros, selectedVideoId, selectedIntroId } = useVideoStore();
  const { selectedTracks, totalDuration } = useSelectionStore();

  const [settings, setSettings] = useState<ExportSettings>({
    videoId: "",
    introId: null,
    musicIds: [],
    outputPath: "",
    resolution: "P1080",
    bitrate: 8_000_000,
    fps: 30,
    introPosition: "Start",
    introTimeMs: null,
    loopMode: "Auto",
    loopCount: null,
    aspectRatioHandling: "Crop",
  });

  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<ExportProgress | null>(null);
  const [currentJobId, setCurrentJobId] = useState<string | null>(null);
  const [estimatedSize, setEstimatedSize] = useState<number | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  const selectedVideo = videos.find((v) => v.id === selectedVideoId);
  const selectedIntro = intros.find((i) => i.id === selectedIntroId);

  // Update settings when selections change
  useEffect(() => {
    setSettings((prev) => ({
      ...prev,
      videoId: selectedVideoId || "",
      introId: selectedIntroId || null,
      musicIds: selectedTracks.map((t) => t.id),
    }));
  }, [selectedVideoId, selectedIntroId, selectedTracks]);

  // Listen for export progress events
  useEffect(() => {
    const unlisten = listen<ExportProgress>("export-progress", (event) => {
      setExportProgress(event.payload);
      if (event.payload.status === "Completed") {
        setIsExporting(false);
        setExportProgress(null);
        setCurrentJobId(null);
        toast.success("Export completed successfully!");
      } else if (event.payload.status === "Failed") {
        setIsExporting(false);
        setExportProgress(null);
        setCurrentJobId(null);
        toast.error(event.payload.error || "Export failed");
      } else if (event.payload.status === "Cancelled") {
        setIsExporting(false);
        setExportProgress(null);
        setCurrentJobId(null);
        toast("Export cancelled");
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  // Estimate file size when settings change
  useEffect(() => {
    const estimateSize = async () => {
      if (settings.musicIds.length === 0) {
        setEstimatedSize(null);
        return;
      }

      try {
        const size = await invoke<number>("estimate_export_size", { settings });
        setEstimatedSize(size);
      } catch {
        setEstimatedSize(null);
      }
    };

    estimateSize();
  }, [settings.resolution, settings.bitrate, settings.musicIds]);

  const handleSelectOutputPath = async () => {
    const path = await save({
      filters: [{ name: "Video Files", extensions: ["mp4"] }],
      defaultPath: "output.mp4",
    });

    if (path) {
      setSettings((prev) => ({ ...prev, outputPath: path }));
    }
  };

  const handleStartExport = async () => {
    if (!settings.videoId) {
      toast.error("Please select a video");
      return;
    }

    if (settings.musicIds.length === 0) {
      toast.error("Please select at least one music track");
      return;
    }

    if (!settings.outputPath) {
      toast.error("Please select an output path");
      return;
    }

    setIsExporting(true);
    setExportProgress(null);
    setCurrentJobId(null);

    try {
      const jobId = await invoke<string>("start_export", { settings });
      setCurrentJobId(jobId);
    } catch (error) {
      setIsExporting(false);
      toast.error(`Failed to start export: ${error}`);
    }
  };

  const handleCancelExport = async () => {
    const jobId = currentJobId || exportProgress?.jobId;
    if (jobId) {
      try {
        await invoke("cancel_export", { jobId });
      } catch (error) {
        toast.error(`Failed to cancel export: ${error}`);
      }
    }
    // Close the modal immediately
    setIsExporting(false);
    setExportProgress(null);
    setCurrentJobId(null);
  };

  const canExport = selectedVideoId && selectedTracks.length > 0 && settings.outputPath;

  return (
    <div className="space-y-6">
      {/* Summary Section */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Export Summary</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Selected Video */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2 text-gray-600">
              <Video className="w-4 h-4" />
              <span className="text-sm font-medium">Background Video</span>
            </div>
            {selectedVideo ? (
              <div>
                <p className="font-medium truncate">{selectedVideo.name}</p>
                <p className="text-sm text-gray-500">
                  {selectedVideo.width}x{selectedVideo.height} | {formatDuration(selectedVideo.durationMs)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">No video selected</p>
            )}
          </div>

          {/* Selected Intro */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2 text-gray-600">
              <Film className="w-4 h-4" />
              <span className="text-sm font-medium">Intro Overlay</span>
            </div>
            {selectedIntro ? (
              <div>
                <p className="font-medium truncate">{selectedIntro.name}</p>
                <p className="text-sm text-gray-500">
                  {formatDuration(selectedIntro.durationMs)}
                  {!selectedIntro.hasAlpha && (
                    <span className="ml-2 text-yellow-600">No Alpha</span>
                  )}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">No intro selected (optional)</p>
            )}
          </div>

          {/* Selected Music */}
          <div className="border border-gray-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2 text-gray-600">
              <Music className="w-4 h-4" />
              <span className="text-sm font-medium">Music Tracks</span>
            </div>
            {selectedTracks.length > 0 ? (
              <div>
                <p className="font-medium">{selectedTracks.length} track(s)</p>
                <p className="text-sm text-gray-500">
                  Total: {formatDuration(totalDuration)}
                </p>
              </div>
            ) : (
              <p className="text-sm text-gray-400 italic">No music selected</p>
            )}
          </div>
        </div>
      </div>

      {/* Export Settings */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Settings className="w-5 h-5" />
          Export Settings
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Resolution */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Resolution
            </label>
            <select
              value={settings.resolution}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  resolution: e.target.value as Resolution,
                }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {RESOLUTIONS.map((res) => (
                <option key={res.value} value={res.value}>
                  {res.label} ({res.dimensions})
                </option>
              ))}
            </select>
          </div>

          {/* FPS */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Frame Rate
            </label>
            <select
              value={settings.fps}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, fps: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {FPS_OPTIONS.map((fps) => (
                <option key={fps} value={fps}>
                  {fps} fps
                </option>
              ))}
            </select>
          </div>

          {/* Aspect Ratio Handling */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Aspect Ratio Handling
            </label>
            <select
              value={settings.aspectRatioHandling}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  aspectRatioHandling: e.target.value as AspectRatioHandling,
                }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {ASPECT_RATIO_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label} - {opt.description}
                </option>
              ))}
            </select>
          </div>

          {/* Video Bitrate */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Video Bitrate
            </label>
            <select
              value={settings.bitrate}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, bitrate: Number(e.target.value) }))
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value={2500000}>2.5 Mbps (Low)</option>
              <option value={5000000}>5 Mbps (Medium)</option>
              <option value={8000000}>8 Mbps (High)</option>
              <option value={16000000}>16 Mbps (Very High)</option>
              <option value={40000000}>40 Mbps (Ultra)</option>
            </select>
          </div>

          {/* Intro Position - only show when intro is selected */}
          {selectedIntro && selectedVideo && (
            <div className="md:col-span-2">
              <IntroPositionSelector
                position={settings.introPosition}
                timeMs={settings.introTimeMs}
                videoDurationMs={totalDuration}
                introDurationMs={selectedIntro.durationMs}
                onChange={(position, timeMs) =>
                  setSettings((prev) => ({
                    ...prev,
                    introPosition: position,
                    introTimeMs: timeMs,
                  }))
                }
              />
            </div>
          )}

          {/* Output Path */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Output File
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settings.outputPath}
                readOnly
                placeholder="Select output file..."
                className="flex-grow px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
              />
              <Button variant="secondary" onClick={handleSelectOutputPath}>
                <FolderOpen className="w-4 h-4 mr-2" />
                Browse
              </Button>
            </div>
          </div>
        </div>

        {/* Output Info - Duration & Estimated Size */}
        {selectedTracks.length > 0 && (
          <div className="mt-6 p-4 bg-linear-to-r from-indigo-50 to-purple-50 rounded-lg border border-indigo-200">
            <h3 className="text-sm font-medium text-indigo-800 mb-3">Output Information</h3>
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center">
                  <Music className="w-5 h-5 text-indigo-600" />
                </div>
                <div>
                  <p className="text-xs text-indigo-600 uppercase tracking-wide">Duration</p>
                  <p className="text-xl font-bold text-indigo-900">{formatDuration(totalDuration)}</p>
                </div>
              </div>
              {estimatedSize && (
                <>
                  <div className="h-10 w-px bg-indigo-200" />
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                      <Download className="w-5 h-5 text-purple-600" />
                    </div>
                    <div>
                      <p className="text-xs text-purple-600 uppercase tracking-wide">Est. File Size</p>
                      <p className="text-xl font-bold text-purple-900">{formatFileSize(estimatedSize)}</p>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Preview Section */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <button
          onClick={() => setShowPreview(!showPreview)}
          className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <Eye className="w-5 h-5" />
            Preview Before Export
          </h2>
          {showPreview ? (
            <ChevronUp className="w-5 h-5 text-gray-400" />
          ) : (
            <ChevronDown className="w-5 h-5 text-gray-400" />
          )}
        </button>
        {showPreview && (
          <div className="px-6 pb-6 border-t border-gray-100">
            <PreviewPanel
              settings={{
                introPosition: settings.introPosition,
                introTimeMs: settings.introTimeMs,
                loopMode: settings.loopMode,
                loopCount: settings.loopCount,
                aspectRatioHandling: settings.aspectRatioHandling,
              }}
              className="mt-4"
            />
          </div>
        )}
      </div>

      {/* Export Button */}
      <div className="flex items-center justify-between bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center gap-4">
          {!canExport && (
            <div className="flex items-center gap-2 text-amber-600">
              <AlertCircle className="w-4 h-4" />
              <span className="text-sm">
                {!selectedVideoId
                  ? "Select a background video"
                  : selectedTracks.length === 0
                  ? "Select at least one music track"
                  : "Select output path"}
              </span>
            </div>
          )}
        </div>

        <Button
          onClick={handleStartExport}
          disabled={!canExport || isExporting}
          isLoading={isExporting}
          size="lg"
        >
          <Download className="w-5 h-5 mr-2" />
          Export Video
        </Button>
      </div>

      {/* Export Progress Modal */}
      <Modal
        isOpen={isExporting && exportProgress !== null}
        onClose={() => {}}
        title="Exporting Video"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">{exportProgress?.currentStep}</span>
            <span className="text-sm font-medium">{exportProgress?.percent.toFixed(1)}%</span>
          </div>

          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-indigo-600 h-2 rounded-full transition-all"
              style={{ width: `${exportProgress?.percent || 0}%` }}
            />
          </div>

          {exportProgress?.eta !== undefined && exportProgress.eta > 0 && (
            <p className="text-sm text-gray-500">
              Estimated time remaining: {Math.floor(exportProgress.eta / 60)}m {exportProgress.eta % 60}s
            </p>
          )}

          <div className="flex justify-end pt-4">
            <Button variant="secondary" onClick={handleCancelExport}>
              <X className="w-4 h-4 mr-2" />
              Cancel
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
