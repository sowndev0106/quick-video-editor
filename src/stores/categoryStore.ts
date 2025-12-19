import { create } from "zustand";
import { Category, CategoryWithCount } from "@/types";
import { categoryService } from "@/services";

interface CategoryState {
  categories: CategoryWithCount[];
  isLoading: boolean;

  fetchCategories: () => Promise<void>;
  createCategory: (name: string, color: string) => Promise<Category>;
  updateCategory: (
    id: string,
    updates: { name?: string; color?: string; sortOrder?: number }
  ) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,

  fetchCategories: async () => {
    set({ isLoading: true });
    try {
      const categories = await categoryService.getAll();
      set({ categories, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createCategory: async (name, color) => {
    const category = await categoryService.create(name, color);
    await get().fetchCategories();
    return category;
  },

  updateCategory: async (id, updates) => {
    await categoryService.update(id, updates);
    await get().fetchCategories();
  },

  deleteCategory: async (id) => {
    await categoryService.delete(id);
    await get().fetchCategories();
  },
}));
