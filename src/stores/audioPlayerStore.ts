import { create } from "zustand";
import { MusicTrack } from "@/types";
import { convertFileSrc } from "@tauri-apps/api/core";

interface AudioPlayerState {
  // Current track
  currentTrack: MusicTrack | null;

  // Playback state
  isPlaying: boolean;
  currentTime: number; // in milliseconds
  volume: number; // 0-1

  // Audio element reference (managed externally)
  audioElement: HTMLAudioElement | null;

  // Actions
  setTrack: (track: MusicTrack | null) => void;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (timeMs: number) => void;
  setVolume: (volume: number) => void;
  setCurrentTime: (timeMs: number) => void;
  setAudioElement: (element: HTMLAudioElement | null) => void;
  stop: () => void;
}

export const useAudioPlayerStore = create<AudioPlayerState>((set, get) => ({
  currentTrack: null,
  isPlaying: false,
  currentTime: 0,
  volume: 1,
  audioElement: null,

  setTrack: (track) => {
    const { audioElement, currentTrack } = get();

    // If same track, just toggle play
    if (track && currentTrack?.id === track.id) {
      get().toggle();
      return;
    }

    // Stop current playback
    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
    }

    set({ currentTrack: track, currentTime: 0, isPlaying: false });

    if (track && audioElement) {
      // Convert file path to asset URL for Tauri
      const audioSrc = convertFileSrc(track.filePath);
      audioElement.src = audioSrc;
      audioElement.load();
      audioElement.play().catch(console.error);
      set({ isPlaying: true });
    }
  },

  play: () => {
    const { audioElement } = get();
    if (audioElement) {
      audioElement.play().catch(console.error);
      set({ isPlaying: true });
    }
  },

  pause: () => {
    const { audioElement } = get();
    if (audioElement) {
      audioElement.pause();
      set({ isPlaying: false });
    }
  },

  toggle: () => {
    const { isPlaying } = get();
    if (isPlaying) {
      get().pause();
    } else {
      get().play();
    }
  },

  seek: (timeMs) => {
    const { audioElement } = get();
    if (audioElement) {
      audioElement.currentTime = timeMs / 1000;
      set({ currentTime: timeMs });
    }
  },

  setVolume: (volume) => {
    const { audioElement } = get();
    const clampedVolume = Math.max(0, Math.min(1, volume));
    if (audioElement) {
      audioElement.volume = clampedVolume;
    }
    set({ volume: clampedVolume });
  },

  setCurrentTime: (timeMs) => {
    set({ currentTime: timeMs });
  },

  setAudioElement: (element) => {
    set({ audioElement: element });
  },

  stop: () => {
    const { audioElement } = get();
    if (audioElement) {
      audioElement.pause();
      audioElement.currentTime = 0;
    }
    set({ currentTrack: null, isPlaying: false, currentTime: 0 });
  },
}));
