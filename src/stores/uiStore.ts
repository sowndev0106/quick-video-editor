import { create } from "zustand";

type Tab = "video" | "intro" | "music" | "export";
type ViewMode = "grid" | "list";

interface UIState {
  // Navigation
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;

  // View modes
  videoViewMode: ViewMode;
  setVideoViewMode: (mode: ViewMode) => void;

  introViewMode: ViewMode;
  setIntroViewMode: (mode: ViewMode) => void;

  musicViewMode: ViewMode;
  setMusicViewMode: (mode: ViewMode) => void;

  // Modals
  isCategoryManagerOpen: boolean;
  setCategoryManagerOpen: (open: boolean) => void;

  isExportSettingsOpen: boolean;
  setExportSettingsOpen: (open: boolean) => void;

  // Preview
  previewVideoId: string | null;
  setPreviewVideoId: (id: string | null) => void;

  previewIntroId: string | null;
  setPreviewIntroId: (id: string | null) => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeTab: "music",
  setActiveTab: (tab) => set({ activeTab: tab }),

  videoViewMode: "grid",
  setVideoViewMode: (mode) => set({ videoViewMode: mode }),

  introViewMode: "grid",
  setIntroViewMode: (mode) => set({ introViewMode: mode }),

  musicViewMode: "list",
  setMusicViewMode: (mode) => set({ musicViewMode: mode }),

  isCategoryManagerOpen: false,
  setCategoryManagerOpen: (open) => set({ isCategoryManagerOpen: open }),

  isExportSettingsOpen: false,
  setExportSettingsOpen: (open) => set({ isExportSettingsOpen: open }),

  previewVideoId: null,
  setPreviewVideoId: (id) => set({ previewVideoId: id }),

  previewIntroId: null,
  setPreviewIntroId: (id) => set({ previewIntroId: id }),
}));
