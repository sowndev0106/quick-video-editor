// Category-related API calls
import { tauriInvoke } from "./tauri";
import { Category, CategoryWithCount } from "@/types";

export const categoryService = {
  async create(name: string, color: string): Promise<Category> {
    return tauriInvoke<Category>("create_category", { name, color });
  },

  async update(
    id: string,
    updates: { name?: string; color?: string; sortOrder?: number }
  ): Promise<void> {
    return tauriInvoke<void>("update_category", {
      id,
      name: updates.name,
      color: updates.color,
      sortOrder: updates.sortOrder,
    });
  },

  async delete(id: string): Promise<void> {
    return tauriInvoke<void>("delete_category", { id });
  },

  async getAll(): Promise<CategoryWithCount[]> {
    return tauriInvoke<CategoryWithCount[]>("get_all_categories");
  },

  async get(id: string): Promise<Category | null> {
    return tauriInvoke<Category | null>("get_category", { id });
  },

  async getMusicCategories(musicId: string): Promise<Category[]> {
    return tauriInvoke<Category[]>("get_music_categories", { musicId });
  },

  async assignCategories(musicIds: string[], categoryIds: string[]): Promise<void> {
    return tauriInvoke<void>("assign_categories", { musicIds, categoryIds });
  },

  async removeCategories(musicIds: string[], categoryIds: string[]): Promise<void> {
    return tauriInvoke<void>("remove_categories", { musicIds, categoryIds });
  },
};
