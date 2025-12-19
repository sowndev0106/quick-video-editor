// Music-related API calls
import { tauriInvoke } from "./tauri";
import type { MusicTrack } from "@/types";

interface MusicBatchImportResult {
  total: number;
  successful: number;
  failed: number;
  tracks: MusicTrack[];
  errors: { filePath: string; error: string }[];
}

interface PaginatedMusic {
  data: MusicTrack[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export const musicService = {
  async import(filePaths: string[]): Promise<MusicBatchImportResult> {
    return tauriInvoke<MusicBatchImportResult>("import_music", { filePaths });
  },

  async importFolder(folderPath: string): Promise<MusicBatchImportResult> {
    return tauriInvoke<MusicBatchImportResult>("import_music_folder", { folderPath });
  },

  async getAll(options: {
    page?: number;
    perPage?: number;
    search?: string;
    categoryIds?: string[];
    categoryFilterMode?: "AND" | "OR";
    sortBy?: string;
    sortOrder?: "asc" | "desc";
    durationMin?: number;
    durationMax?: number;
  }): Promise<PaginatedMusic> {
    return tauriInvoke<PaginatedMusic>("get_all_music", {
      page: options.page,
      perPage: options.perPage,
      search: options.search,
      categoryIds: options.categoryIds,
      categoryFilterMode: options.categoryFilterMode,
      sortBy: options.sortBy,
      sortOrder: options.sortOrder,
      durationMin: options.durationMin,
      durationMax: options.durationMax,
    });
  },

  async get(id: string): Promise<MusicTrack | null> {
    return tauriInvoke<MusicTrack | null>("get_music", { id });
  },

  async delete(id: string): Promise<void> {
    return tauriInvoke<void>("delete_music", { id });
  },

  async deleteBatch(ids: string[]): Promise<void> {
    return tauriInvoke<void>("delete_music_batch", { ids });
  },

  async getRandom(options: {
    count: number;
    categoryIds?: string[];
    excludeIds?: string[];
  }): Promise<MusicTrack[]> {
    return tauriInvoke<MusicTrack[]>("get_random_music", {
      count: options.count,
      categoryIds: options.categoryIds,
      excludeIds: options.excludeIds,
    });
  },

  async generateWaveform(musicId: string): Promise<number[]> {
    return tauriInvoke<number[]>("generate_waveform", { musicId });
  },

  async assignCategories(musicId: string, categoryIds: string[]): Promise<void> {
    return tauriInvoke<void>("assign_music_categories", { musicId, categoryIds });
  },

  async bulkAssignCategories(musicIds: string[], categoryIds: string[]): Promise<void> {
    return tauriInvoke<void>("bulk_assign_categories", { musicIds, categoryIds });
  },
};
