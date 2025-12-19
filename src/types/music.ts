// Music-related types

import { Category } from "./category";

export interface MusicTrack {
  id: string;
  title: string;
  artist?: string;
  filePath: string;
  durationMs: number;
  fileSize: number;
  sampleRate?: number;
  bitrate?: number;
  waveformData?: number[];
  categories: Category[];
  createdAt: string;
  updatedAt: string;
}

export interface MusicImportResult {
  success: boolean;
  track?: MusicTrack;
  error?: string;
}

export interface MusicBatchImportResult {
  total: number;
  successful: number;
  failed: number;
  tracks: MusicTrack[];
  errors: { filePath: string; error: string }[];
}

export interface MusicFilters {
  search: string;
  categoryIds: string[];
  categoryFilterMode: "AND" | "OR";
  sortBy: "title" | "artist" | "duration" | "createdAt";
  sortOrder: "asc" | "desc";
  durationRange: [number, number] | null;
}

export const defaultMusicFilters: MusicFilters = {
  search: "",
  categoryIds: [],
  categoryFilterMode: "OR",
  sortBy: "createdAt",
  sortOrder: "desc",
  durationRange: null,
};
