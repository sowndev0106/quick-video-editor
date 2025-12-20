import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Resolution, AspectRatioHandling, IntroPosition, LoopMode } from "@/types";

export type Theme = "light" | "dark" | "system";

interface DefaultExportSettings {
  resolution: Resolution;
  fps: number;
  aspectRatioHandling: AspectRatioHandling;
  introPosition: IntroPosition;
  loopMode: LoopMode;
}

interface AppSettings {
  // Theme
  theme: Theme;

  // Default export settings
  defaultExport: DefaultExportSettings;
  defaultOutputPath: string | null;

  // UI preferences
  confirmBeforeDelete: boolean;
  showWaveforms: boolean;
  autoPlayPreview: boolean;

  // Import preferences
  copyFilesToLibrary: boolean;
  generateWaveformsOnImport: boolean;
  generateThumbnailsOnImport: boolean;

  // Random picker
  defaultRandomCount: number;
  excludeSelectedFromRandom: boolean;

  // Performance
  thumbnailCacheSize: number; // in MB
  waveformCacheSize: number; // in MB
}

interface SettingsState extends AppSettings {
  // Actions
  setTheme: (theme: Theme) => void;
  setDefaultExport: (settings: Partial<DefaultExportSettings>) => void;
  setDefaultOutputPath: (path: string | null) => void;
  setConfirmBeforeDelete: (confirm: boolean) => void;
  setShowWaveforms: (show: boolean) => void;
  setAutoPlayPreview: (autoPlay: boolean) => void;
  setCopyFilesToLibrary: (copy: boolean) => void;
  setGenerateWaveformsOnImport: (generate: boolean) => void;
  setGenerateThumbnailsOnImport: (generate: boolean) => void;
  setDefaultRandomCount: (count: number) => void;
  setExcludeSelectedFromRandom: (exclude: boolean) => void;
  setThumbnailCacheSize: (size: number) => void;
  setWaveformCacheSize: (size: number) => void;
  resetToDefaults: () => void;
}

const defaultSettings: AppSettings = {
  // Theme
  theme: "system",

  // Default export settings
  defaultExport: {
    resolution: "P1080",
    fps: 30,
    aspectRatioHandling: "Crop",
    introPosition: "Start",
    loopMode: "Auto",
  },
  defaultOutputPath: null,

  // UI preferences
  confirmBeforeDelete: true,
  showWaveforms: true,
  autoPlayPreview: false,

  // Import preferences
  copyFilesToLibrary: true,
  generateWaveformsOnImport: true,
  generateThumbnailsOnImport: true,

  // Random picker
  defaultRandomCount: 10,
  excludeSelectedFromRandom: true,

  // Performance
  thumbnailCacheSize: 100, // 100 MB
  waveformCacheSize: 50, // 50 MB
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaultSettings,

      setTheme: (theme) => set({ theme }),

      setDefaultExport: (settings) =>
        set((state) => ({
          defaultExport: { ...state.defaultExport, ...settings },
        })),

      setDefaultOutputPath: (defaultOutputPath) => set({ defaultOutputPath }),

      setConfirmBeforeDelete: (confirmBeforeDelete) => set({ confirmBeforeDelete }),

      setShowWaveforms: (showWaveforms) => set({ showWaveforms }),

      setAutoPlayPreview: (autoPlayPreview) => set({ autoPlayPreview }),

      setCopyFilesToLibrary: (copyFilesToLibrary) => set({ copyFilesToLibrary }),

      setGenerateWaveformsOnImport: (generateWaveformsOnImport) =>
        set({ generateWaveformsOnImport }),

      setGenerateThumbnailsOnImport: (generateThumbnailsOnImport) =>
        set({ generateThumbnailsOnImport }),

      setDefaultRandomCount: (defaultRandomCount) => set({ defaultRandomCount }),

      setExcludeSelectedFromRandom: (excludeSelectedFromRandom) =>
        set({ excludeSelectedFromRandom }),

      setThumbnailCacheSize: (thumbnailCacheSize) => set({ thumbnailCacheSize }),

      setWaveformCacheSize: (waveformCacheSize) => set({ waveformCacheSize }),

      resetToDefaults: () => set(defaultSettings),
    }),
    {
      name: "quick-video-editor-settings",
      version: 1,
    }
  )
);

// Helper hook for theme detection
export function getEffectiveTheme(theme: Theme): "light" | "dark" {
  if (theme === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  return theme;
}
