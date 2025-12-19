import { create } from "zustand";
import { MusicTrack } from "@/types";

interface SelectionState {
  // Selected tracks for export (ordered list)
  selectedTracks: MusicTrack[];

  // Computed
  totalDuration: number;

  // Actions
  addTrack: (track: MusicTrack) => void;
  addTracks: (tracks: MusicTrack[]) => void;
  removeTrack: (id: string) => void;
  reorderTracks: (fromIndex: number, toIndex: number) => void;
  clearTracks: () => void;
  clearSelection: () => void;
  setTracks: (tracks: MusicTrack[]) => void;

  // Computed getter
  getTotalDuration: () => number;
}

const calculateTotalDuration = (tracks: MusicTrack[]): number => {
  return tracks.reduce((total, track) => total + track.durationMs, 0);
};

export const useSelectionStore = create<SelectionState>((set, get) => ({
  selectedTracks: [],
  totalDuration: 0,

  addTrack: (track) => {
    set((state) => {
      // Don't add duplicates
      if (state.selectedTracks.some((t) => t.id === track.id)) {
        return state;
      }
      const newTracks = [...state.selectedTracks, track];
      return {
        selectedTracks: newTracks,
        totalDuration: calculateTotalDuration(newTracks),
      };
    });
  },

  addTracks: (tracks) => {
    set((state) => {
      const existingIds = new Set(state.selectedTracks.map((t) => t.id));
      const newTracks = tracks.filter((t) => !existingIds.has(t.id));
      const allTracks = [...state.selectedTracks, ...newTracks];
      return {
        selectedTracks: allTracks,
        totalDuration: calculateTotalDuration(allTracks),
      };
    });
  },

  removeTrack: (id) => {
    set((state) => {
      const newTracks = state.selectedTracks.filter((t) => t.id !== id);
      return {
        selectedTracks: newTracks,
        totalDuration: calculateTotalDuration(newTracks),
      };
    });
  },

  reorderTracks: (fromIndex, toIndex) => {
    set((state) => {
      const tracks = [...state.selectedTracks];
      const [removed] = tracks.splice(fromIndex, 1);
      tracks.splice(toIndex, 0, removed);
      return { selectedTracks: tracks };
    });
  },

  clearTracks: () => {
    set({ selectedTracks: [], totalDuration: 0 });
  },

  clearSelection: () => {
    set({ selectedTracks: [], totalDuration: 0 });
  },

  setTracks: (tracks) => {
    set({
      selectedTracks: tracks,
      totalDuration: calculateTotalDuration(tracks),
    });
  },

  getTotalDuration: () => {
    return get().selectedTracks.reduce((total, track) => total + track.durationMs, 0);
  },
}));
