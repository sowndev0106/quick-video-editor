import { useState, useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { X, CheckCircle, XCircle, Loader2, ChevronDown, ChevronUp, Trash2, Play } from "lucide-react";
import { Button, Modal, ProgressBar } from "@/components/ui";
import { exportService } from "@/services";
import { cn } from "@/utils";
import type { ExportSettings } from "@/types";
import toast from "react-hot-toast";

interface BatchExportProgress {
  batchId: string;
  totalExports: number;
  currentExport: number;
  currentJobId: string;
  overallPercent: number;
  currentExportPercent: number;
  currentStep: string;
  completedExports: string[];
  failedExports: { jobId: string; settingsIndex: number; error: string }[];
  isComplete: boolean;
}

interface QueueItem {
  id: string;
  settings: ExportSettings;
  status: "pending" | "running" | "completed" | "failed";
  progress: number;
  error?: string;
}

interface BatchExportQueueProps {
  isOpen: boolean;
  onClose: () => void;
  items: QueueItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onStart: () => void;
}

export function BatchExportQueue({
  isOpen,
  onClose,
  items,
  onRemove,
  onClear,
  onStart,
}: BatchExportQueueProps) {
  const [batchProgress, setBatchProgress] = useState<BatchExportProgress | null>(null);
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  // Listen for batch export progress
  useEffect(() => {
    const unlisten = listen<BatchExportProgress>("batch-export-progress", (event) => {
      setBatchProgress(event.payload);
      if (event.payload.isComplete) {
        setIsExporting(false);
        const { completedExports, failedExports } = event.payload;
        if (failedExports.length === 0) {
          toast.success(`Batch export complete! ${completedExports.length} files exported.`);
        } else {
          toast.error(`Batch export finished with ${failedExports.length} errors.`);
        }
      }
    });

    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  const handleStartBatch = async () => {
    if (items.length === 0) return;
    setIsExporting(true);
    setBatchProgress(null);

    try {
      const settingsList = items.map((item) => item.settings);
      await exportService.batchExport({ settingsList });
      onStart();
    } catch (error) {
      setIsExporting(false);
      toast.error(`Failed to start batch export: ${error}`);
    }
  };

  const handleCancelBatch = async () => {
    if (batchProgress?.batchId) {
      try {
        await exportService.cancelExport(batchProgress.batchId);
      } catch (error) {
        toast.error(`Failed to cancel batch: ${error}`);
      }
    }
  };

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const completedCount = items.filter((i) => i.status === "completed").length;
  const failedCount = items.filter((i) => i.status === "failed").length;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Batch Export Queue" size="lg">
      <div className="space-y-4">
        {/* Summary */}
        <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-4 text-sm">
            <span className="text-gray-600">
              <span className="font-medium">{items.length}</span> total
            </span>
            <span className="text-yellow-600">
              <span className="font-medium">{pendingCount}</span> pending
            </span>
            <span className="text-green-600">
              <span className="font-medium">{completedCount}</span> completed
            </span>
            {failedCount > 0 && (
              <span className="text-red-600">
                <span className="font-medium">{failedCount}</span> failed
              </span>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={onClear} disabled={isExporting}>
            <Trash2 className="w-4 h-4 mr-1" />
            Clear
          </Button>
        </div>

        {/* Overall Progress */}
        {isExporting && batchProgress && (
          <div className="p-4 bg-indigo-50 rounded-lg space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-indigo-700">
                Exporting {batchProgress.currentExport} of {batchProgress.totalExports}
              </span>
              <span className="text-indigo-600">
                {batchProgress.overallPercent.toFixed(1)}%
              </span>
            </div>
            <ProgressBar
              value={batchProgress.overallPercent}
              color="indigo"
              size="md"
            />
            <p className="text-xs text-indigo-600">{batchProgress.currentStep}</p>
          </div>
        )}

        {/* Queue List */}
        <div className="max-h-80 overflow-y-auto space-y-2">
          {items.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              No exports in queue. Add exports from the main panel.
            </p>
          ) : (
            items.map((item, index) => (
              <BatchExportItem
                key={item.id}
                item={item}
                index={index}
                isExpanded={expandedItem === item.id}
                onToggleExpand={() =>
                  setExpandedItem(expandedItem === item.id ? null : item.id)
                }
                onRemove={() => onRemove(item.id)}
                isExporting={isExporting}
                currentProgress={
                  batchProgress?.currentJobId === item.id
                    ? batchProgress.currentExportPercent
                    : undefined
                }
              />
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          {isExporting ? (
            <Button variant="secondary" onClick={handleCancelBatch}>
              <X className="w-4 h-4 mr-2" />
              Cancel Batch
            </Button>
          ) : (
            <Button onClick={handleStartBatch} disabled={pendingCount === 0}>
              <Play className="w-4 h-4 mr-2" />
              Start Export ({pendingCount})
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}

interface BatchExportItemProps {
  item: QueueItem;
  index: number;
  isExpanded: boolean;
  onToggleExpand: () => void;
  onRemove: () => void;
  isExporting: boolean;
  currentProgress?: number;
}

function BatchExportItem({
  item,
  index,
  isExpanded,
  onToggleExpand,
  onRemove,
  isExporting,
  currentProgress,
}: BatchExportItemProps) {
  const statusIcon = {
    pending: <div className="w-5 h-5 rounded-full border-2 border-gray-300" />,
    running: <Loader2 className="w-5 h-5 text-indigo-600 animate-spin" />,
    completed: <CheckCircle className="w-5 h-5 text-green-500" />,
    failed: <XCircle className="w-5 h-5 text-red-500" />,
  };

  const statusText = {
    pending: "Pending",
    running: "Exporting...",
    completed: "Completed",
    failed: "Failed",
  };

  const isRunning = item.status === "running" || currentProgress !== undefined;

  return (
    <div
      className={cn(
        "border rounded-lg overflow-hidden transition-colors",
        item.status === "failed" && "border-red-200 bg-red-50",
        item.status === "completed" && "border-green-200 bg-green-50",
        isRunning && "border-indigo-200 bg-indigo-50"
      )}
    >
      <div className="flex items-center gap-3 p-3">
        {statusIcon[isRunning ? "running" : item.status]}

        <div className="flex-1 min-w-0">
          <p className="font-medium text-gray-900 truncate">
            Export #{index + 1}
          </p>
          <p className="text-xs text-gray-500 truncate">
            {item.settings.outputPath || "No output path set"}
          </p>
        </div>

        <span
          className={cn(
            "text-xs font-medium px-2 py-0.5 rounded",
            item.status === "pending" && "bg-gray-100 text-gray-600",
            isRunning && "bg-indigo-100 text-indigo-600",
            item.status === "completed" && "bg-green-100 text-green-600",
            item.status === "failed" && "bg-red-100 text-red-600"
          )}
        >
          {isRunning ? `${(currentProgress || 0).toFixed(0)}%` : statusText[item.status]}
        </span>

        <button
          onClick={onToggleExpand}
          className="p-1 text-gray-400 hover:text-gray-600"
        >
          {isExpanded ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>

        <button
          onClick={onRemove}
          disabled={isExporting && item.status === "running"}
          className={cn(
            "p-1 text-gray-400 hover:text-red-500 transition-colors",
            isExporting && item.status === "running" && "opacity-50 cursor-not-allowed"
          )}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Progress bar for running item */}
      {isRunning && (
        <div className="px-3 pb-2">
          <ProgressBar
            value={currentProgress || 0}
            size="sm"
            color="indigo"
            animated
          />
        </div>
      )}

      {/* Expanded details */}
      {isExpanded && (
        <div className="px-3 pb-3 pt-1 border-t text-xs text-gray-600 space-y-1">
          <p>
            <span className="font-medium">Resolution:</span> {item.settings.resolution}
          </p>
          <p>
            <span className="font-medium">FPS:</span> {item.settings.fps}
          </p>
          <p>
            <span className="font-medium">Music Tracks:</span> {item.settings.musicIds.length}
          </p>
          {item.error && (
            <p className="text-red-600">
              <span className="font-medium">Error:</span> {item.error}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

// Hook for managing batch export queue
export function useBatchExportQueue() {
  const [items, setItems] = useState<QueueItem[]>([]);

  const addToQueue = (settings: ExportSettings) => {
    const newItem: QueueItem = {
      id: crypto.randomUUID(),
      settings,
      status: "pending",
      progress: 0,
    };
    setItems((prev) => [...prev, newItem]);
    return newItem.id;
  };

  const removeFromQueue = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const clearQueue = () => {
    setItems((prev) => prev.filter((item) => item.status === "running"));
  };

  const updateItemStatus = (
    id: string,
    status: QueueItem["status"],
    progress?: number,
    error?: string
  ) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, status, progress: progress ?? item.progress, error }
          : item
      )
    );
  };

  return {
    items,
    addToQueue,
    removeFromQueue,
    clearQueue,
    updateItemStatus,
  };
}
