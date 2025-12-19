import { create } from "zustand";
import { Video, Intro } from "@/types";
import { videoService } from "@/services";

interface VideoState {
  // Data
  videos: Video[];
  intros: Intro[];

  // Selected items
  selectedVideoId: string | null;
  selectedIntroId: string | null;

  // Loading states
  isLoading: boolean;
  isImporting: boolean;

  // Actions
  fetchVideos: () => Promise<void>;
  fetchIntros: () => Promise<void>;
  importVideo: (filePath: string) => Promise<Video>;
  importIntro: (filePath: string) => Promise<Intro>;
  deleteVideo: (id: string) => Promise<void>;
  deleteIntro: (id: string) => Promise<void>;
  selectVideo: (id: string | null) => void;
  selectIntro: (id: string | null) => void;
}

export const useVideoStore = create<VideoState>((set) => ({
  videos: [],
  intros: [],
  selectedVideoId: null,
  selectedIntroId: null,
  isLoading: false,
  isImporting: false,

  fetchVideos: async () => {
    set({ isLoading: true });
    try {
      const videos = await videoService.getAllVideos();
      set({ videos, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchIntros: async () => {
    set({ isLoading: true });
    try {
      const intros = await videoService.getAllIntros();
      set({ intros, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  importVideo: async (filePath: string) => {
    set({ isImporting: true });
    try {
      const video = await videoService.importVideo(filePath);
      set((state) => ({
        videos: [video, ...state.videos],
        isImporting: false,
      }));
      return video;
    } catch (error) {
      set({ isImporting: false });
      throw error;
    }
  },

  importIntro: async (filePath: string) => {
    set({ isImporting: true });
    try {
      const intro = await videoService.importIntro(filePath);
      set((state) => ({
        intros: [intro, ...state.intros],
        isImporting: false,
      }));
      return intro;
    } catch (error) {
      set({ isImporting: false });
      throw error;
    }
  },

  deleteVideo: async (id: string) => {
    await videoService.deleteVideo(id);
    set((state) => ({
      videos: state.videos.filter((v) => v.id !== id),
      selectedVideoId: state.selectedVideoId === id ? null : state.selectedVideoId,
    }));
  },

  deleteIntro: async (id: string) => {
    await videoService.deleteIntro(id);
    set((state) => ({
      intros: state.intros.filter((i) => i.id !== id),
      selectedIntroId: state.selectedIntroId === id ? null : state.selectedIntroId,
    }));
  },

  selectVideo: (id: string | null) => {
    set({ selectedVideoId: id });
  },

  selectIntro: (id: string | null) => {
    set({ selectedIntroId: id });
  },
}));
