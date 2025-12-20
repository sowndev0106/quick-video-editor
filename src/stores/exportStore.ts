import { create } from "zustand";
import { listen } from "@tauri-apps/api/event";
import {
  ExportSettings,
  ExportProgress,
  ExportJob,
  Resolution,
  AspectRatioHandling,
  IntroPosition,
  LoopMode,
  RESOLUTION_INFO,
  defaultExportSettings,
} from "@/types";
import { exportService } from "@/services";

interface ExportState {
  // Current export settings
  settings: Partial<ExportSettings>;

  // Export jobs
  currentJob: ExportJob | null;
  jobHistory: ExportJob[];

  // Progress tracking
  progress: ExportProgress | null;
  isExporting: boolean;

  // Batch export queue
  batchQueue: ExportSettings[];
  batchProgress: {
    totalExports: number;
    currentExport: number;
    completedExports: string[];
    failedExports: { jobId: string; error: string }[];
  } | null;

  // Modal state
  isProgressModalOpen: boolean;
  isBatchQueueOpen: boolean;

  // Actions
  updateSettings: (settings: Partial<ExportSettings>) => void;
  resetSettings: () => void;
  setResolution: (resolution: Resolution) => void;
  setFps: (fps: number) => void;
  setAspectRatioHandling: (handling: AspectRatioHandling) => void;
  setIntroPosition: (position: IntroPosition, timeMs?: number) => void;
  setLoopMode: (mode: LoopMode, count?: number) => void;
  setOutputPath: (path: string) => void;

  // Export actions
  startExport: (settings: ExportSettings) => Promise<string | null>;
  cancelExport: () => Promise<void>;
  setProgress: (progress: ExportProgress | null) => void;

  // Batch actions
  addToBatchQueue: (settings: ExportSettings) => void;
  removeFromBatchQueue: (index: number) => void;
  clearBatchQueue: () => void;
  startBatchExport: () => Promise<void>;

  // Modal actions
  openProgressModal: () => void;
  closeProgressModal: () => void;
  openBatchQueue: () => void;
  closeBatchQueue: () => void;

  // Estimate
  estimatedSize: number | null;
  setEstimatedSize: (size: number | null) => void;
  calculateEstimate: () => Promise<void>;

  // Initialize event listeners
  initListeners: () => () => void;
}

export const useExportStore = create<ExportState>((set, get) => ({
  settings: { ...defaultExportSettings },
  currentJob: null,
  jobHistory: [],
  progress: null,
  isExporting: false,
  batchQueue: [],
  batchProgress: null,
  isProgressModalOpen: false,
  isBatchQueueOpen: false,
  estimatedSize: null,

  updateSettings: (newSettings) => {
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    }));
  },

  resetSettings: () => {
    set({ settings: { ...defaultExportSettings }, estimatedSize: null });
  },

  setResolution: (resolution) => {
    const info = RESOLUTION_INFO[resolution];
    set((state) => ({
      settings: {
        ...state.settings,
        resolution,
        bitrate: info.recommendedBitrate,
      },
    }));
  },

  setFps: (fps) => {
    set((state) => ({
      settings: { ...state.settings, fps },
    }));
  },

  setAspectRatioHandling: (aspectRatioHandling) => {
    set((state) => ({
      settings: { ...state.settings, aspectRatioHandling },
    }));
  },

  setIntroPosition: (introPosition, timeMs) => {
    set((state) => ({
      settings: {
        ...state.settings,
        introPosition,
        introTimeMs: introPosition === "AtTime" ? (timeMs ?? 0) : null,
      },
    }));
  },

  setLoopMode: (loopMode, count) => {
    set((state) => ({
      settings: {
        ...state.settings,
        loopMode,
        loopCount: loopMode === "Fixed" ? (count ?? 1) : null,
      },
    }));
  },

  setOutputPath: (outputPath) => {
    set((state) => ({
      settings: { ...state.settings, outputPath },
    }));
  },

  startExport: async (settings) => {
    set({
      isExporting: true,
      isProgressModalOpen: true,
      progress: {
        jobId: "",
        status: "Pending",
        percent: 0,
        currentStep: "Starting export...",
      },
    });

    try {
      const jobId = await exportService.startExport(settings);

      const job: ExportJob = {
        id: jobId,
        status: "Running",
        progress: 0,
        settings,
        startedAt: new Date().toISOString(),
      };

      set({ currentJob: job });
      return jobId;
    } catch (error) {
      set({
        isExporting: false,
        progress: {
          jobId: "",
          status: "Failed",
          percent: 0,
          currentStep: "Failed to start export",
          error: String(error),
        },
      });
      return null;
    }
  },

  cancelExport: async () => {
    const { currentJob } = get();
    if (!currentJob) return;

    try {
      await exportService.cancelExport(currentJob.id);
      set({
        isExporting: false,
        progress: {
          jobId: currentJob.id,
          status: "Cancelled",
          percent: 0,
          currentStep: "Export cancelled",
        },
      });
    } catch (error) {
      console.error("Failed to cancel export:", error);
    }
  },

  setProgress: (progress) => {
    set({ progress });

    if (progress?.status === "Completed" || progress?.status === "Failed" || progress?.status === "Cancelled") {
      const { currentJob, jobHistory } = get();
      if (currentJob) {
        const completedJob: ExportJob = {
          ...currentJob,
          status: progress.status,
          progress: progress.percent,
          completedAt: new Date().toISOString(),
          error: progress.error,
        };
        set({
          isExporting: false,
          currentJob: null,
          jobHistory: [completedJob, ...jobHistory].slice(0, 50), // Keep last 50 jobs
        });
      }
    }
  },

  addToBatchQueue: (settings) => {
    set((state) => ({
      batchQueue: [...state.batchQueue, settings],
    }));
  },

  removeFromBatchQueue: (index) => {
    set((state) => ({
      batchQueue: state.batchQueue.filter((_, i) => i !== index),
    }));
  },

  clearBatchQueue: () => {
    set({ batchQueue: [] });
  },

  startBatchExport: async () => {
    const { batchQueue } = get();
    if (batchQueue.length === 0) return;

    set({
      isExporting: true,
      batchProgress: {
        totalExports: batchQueue.length,
        currentExport: 0,
        completedExports: [],
        failedExports: [],
      },
    });

    try {
      await exportService.batchExport({ settingsList: batchQueue });
    } catch (error) {
      console.error("Batch export failed:", error);
      set({ isExporting: false });
    }
  },

  openProgressModal: () => set({ isProgressModalOpen: true }),
  closeProgressModal: () => set({ isProgressModalOpen: false }),
  openBatchQueue: () => set({ isBatchQueueOpen: true }),
  closeBatchQueue: () => set({ isBatchQueueOpen: false }),

  setEstimatedSize: (estimatedSize) => set({ estimatedSize }),

  calculateEstimate: async () => {
    const { settings } = get();
    if (!settings.videoId || !settings.musicIds?.length) {
      set({ estimatedSize: null });
      return;
    }

    try {
      const estimatedBytes = await exportService.estimateSize(settings as ExportSettings);
      set({ estimatedSize: estimatedBytes });
    } catch (error) {
      console.error("Failed to estimate size:", error);
      set({ estimatedSize: null });
    }
  },

  initListeners: () => {
    const unlistenProgress = listen<ExportProgress>("export-progress", (event) => {
      get().setProgress(event.payload);
    });

    const unlistenBatchProgress = listen<{
      batchId: string;
      totalExports: number;
      currentExport: number;
      overallPercent: number;
      completedExports: string[];
      failedExports: { jobId: string; error: string }[];
      isComplete: boolean;
    }>("batch-export-progress", (event) => {
      set({
        batchProgress: {
          totalExports: event.payload.totalExports,
          currentExport: event.payload.currentExport,
          completedExports: event.payload.completedExports,
          failedExports: event.payload.failedExports,
        },
      });

      if (event.payload.isComplete) {
        set({ isExporting: false });
      }
    });

    return () => {
      unlistenProgress.then((fn) => fn());
      unlistenBatchProgress.then((fn) => fn());
    };
  },
}));
