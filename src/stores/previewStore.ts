import { create } from "zustand";
import { listen, UnlistenFn } from "@tauri-apps/api/event";
import { previewService } from "@/services";
import type {
  PreviewSettings,
  PreviewResult,
  PreviewProgress,
  PreviewStatus,
  TimelineInfo,
} from "@/types";

interface PreviewState {
  // Preview state
  previewId: string | null;
  previewPath: string | null;
  status: PreviewStatus;
  progress: number;
  currentStep: string;
  error: string | null;

  // Timeline info (can be calculated without generating)
  timeline: TimelineInfo | null;

  // Preview result
  result: PreviewResult | null;

  // Actions
  generatePreview: (settings: PreviewSettings) => Promise<PreviewResult>;
  cancelPreview: () => Promise<void>;
  getTimeline: (settings: PreviewSettings) => Promise<TimelineInfo>;
  clearPreview: () => void;
  cleanupPreviews: () => Promise<number>;

  // Internal
  _unlistenProgress: UnlistenFn | null;
  _setupProgressListener: () => Promise<void>;
  _cleanupProgressListener: () => void;
}

export const usePreviewStore = create<PreviewState>((set, get) => ({
  previewId: null,
  previewPath: null,
  status: "pending",
  progress: 0,
  currentStep: "",
  error: null,
  timeline: null,
  result: null,
  _unlistenProgress: null,

  _setupProgressListener: async () => {
    // Clean up existing listener first
    get()._cleanupProgressListener();

    const unlisten = await listen<PreviewProgress>(
      "preview-progress",
      (event) => {
        const progress = event.payload;
        set({
          previewId: progress.previewId,
          status: progress.status,
          progress: progress.percent,
          currentStep: progress.currentStep,
          error: progress.error || null,
          previewPath: progress.previewPath || null,
        });
      }
    );

    set({ _unlistenProgress: unlisten });
  },

  _cleanupProgressListener: () => {
    const unlisten = get()._unlistenProgress;
    if (unlisten) {
      unlisten();
      set({ _unlistenProgress: null });
    }
  },

  generatePreview: async (settings: PreviewSettings) => {
    // Setup progress listener
    await get()._setupProgressListener();

    // Reset state
    set({
      status: "generating",
      progress: 0,
      currentStep: "Preparing...",
      error: null,
      previewPath: null,
      result: null,
    });

    try {
      const result = await previewService.generatePreview(settings);
      set({
        status: "ready",
        progress: 100,
        currentStep: "Preview ready",
        previewPath: result.previewPath,
        timeline: result.timeline,
        result,
      });
      return result;
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      set({
        status: "failed",
        error: errorMessage,
        currentStep: "Failed",
      });
      throw error;
    } finally {
      get()._cleanupProgressListener();
    }
  },

  cancelPreview: async () => {
    try {
      await previewService.cancelPreview();
      set({
        status: "cancelled",
        currentStep: "Cancelled",
      });
    } finally {
      get()._cleanupProgressListener();
    }
  },

  getTimeline: async (settings: PreviewSettings) => {
    const timeline = await previewService.getTimeline(settings);
    set({ timeline });
    return timeline;
  },

  clearPreview: () => {
    get()._cleanupProgressListener();
    set({
      previewId: null,
      previewPath: null,
      status: "pending",
      progress: 0,
      currentStep: "",
      error: null,
      timeline: null,
      result: null,
    });
  },

  cleanupPreviews: async () => {
    const bytes = await previewService.cleanupPreviews();
    get().clearPreview();
    return bytes;
  },
}));
