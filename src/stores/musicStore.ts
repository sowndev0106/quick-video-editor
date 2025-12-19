import { create } from "zustand";
import { immer } from "zustand/middleware/immer";
import { MusicTrack, MusicFilters, defaultMusicFilters } from "@/types";
import { musicService } from "@/services";

interface MusicState {
  // Data
  tracks: MusicTrack[];
  totalCount: number;
  currentPage: number;
  perPage: number;
  totalPages: number;

  // Filters
  filters: MusicFilters;

  // Selection
  selectedIds: Set<string>;

  // Player
  playingTrackId: string | null;

  // Loading states
  isLoading: boolean;
  isImporting: boolean;

  // Actions
  fetchTracks: () => Promise<void>;
  importTracks: (filePaths: string[]) => Promise<void>;
  importFolder: (folderPath: string) => Promise<void>;
  deleteTracks: (ids: string[]) => Promise<void>;

  setFilter: <K extends keyof MusicFilters>(key: K, value: MusicFilters[K]) => void;
  resetFilters: () => void;

  toggleSelection: (id: string) => void;
  selectMultiple: (ids: string[]) => void;
  selectAll: () => void;
  clearSelection: () => void;
  selectRandom: (count: number) => Promise<void>;

  setPlayingTrack: (id: string | null) => void;

  setPage: (page: number) => void;
}

export const useMusicStore = create<MusicState>()(
  immer((set, get) => ({
    tracks: [],
    totalCount: 0,
    currentPage: 1,
    perPage: 50,
    totalPages: 0,
    filters: { ...defaultMusicFilters },
    selectedIds: new Set(),
    playingTrackId: null,
    isLoading: false,
    isImporting: false,

    fetchTracks: async () => {
      set({ isLoading: true });
      try {
        const { filters, currentPage, perPage } = get();
        const result = await musicService.getAll({
          page: currentPage,
          perPage,
          search: filters.search || undefined,
          categoryIds: filters.categoryIds.length > 0 ? filters.categoryIds : undefined,
          categoryFilterMode: filters.categoryFilterMode,
          sortBy: filters.sortBy,
          sortOrder: filters.sortOrder,
          durationMin: filters.durationRange?.[0],
          durationMax: filters.durationRange?.[1],
        });
        set({
          tracks: result.data,
          totalCount: result.total,
          totalPages: result.totalPages,
          isLoading: false,
        });
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },

    importTracks: async (filePaths) => {
      set({ isImporting: true });
      try {
        await musicService.import(filePaths);
        await get().fetchTracks();
      } finally {
        set({ isImporting: false });
      }
    },

    importFolder: async (folderPath) => {
      set({ isImporting: true });
      try {
        await musicService.importFolder(folderPath);
        await get().fetchTracks();
      } finally {
        set({ isImporting: false });
      }
    },

    deleteTracks: async (ids) => {
      await musicService.deleteBatch(ids);
      set((state) => {
        ids.forEach((id) => state.selectedIds.delete(id));
      });
      await get().fetchTracks();
    },

    setFilter: (key, value) => {
      set((state) => {
        state.filters[key] = value;
        state.currentPage = 1;
      });
      get().fetchTracks();
    },

    resetFilters: () => {
      set({ filters: { ...defaultMusicFilters }, currentPage: 1 });
      get().fetchTracks();
    },

    toggleSelection: (id) => {
      set((state) => {
        if (state.selectedIds.has(id)) {
          state.selectedIds.delete(id);
        } else {
          state.selectedIds.add(id);
        }
      });
    },

    selectMultiple: (ids) => {
      set((state) => {
        ids.forEach((id) => state.selectedIds.add(id));
      });
    },

    selectAll: () => {
      set((state) => {
        state.tracks.forEach((track) => state.selectedIds.add(track.id));
      });
    },

    clearSelection: () => {
      set((state) => {
        state.selectedIds.clear();
      });
    },

    selectRandom: async (count) => {
      const { filters, selectedIds } = get();
      const randomTracks = await musicService.getRandom({
        count,
        categoryIds: filters.categoryIds.length > 0 ? filters.categoryIds : undefined,
        excludeIds: Array.from(selectedIds),
      });
      set((state) => {
        randomTracks.forEach((track) => state.selectedIds.add(track.id));
      });
    },

    setPlayingTrack: (id) => {
      set({ playingTrackId: id });
    },

    setPage: (page) => {
      set({ currentPage: page });
      get().fetchTracks();
    },
  }))
);
