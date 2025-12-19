// Project-related API calls
import { tauriInvoke } from "./tauri";
import type { Project, CreateProjectInput, UpdateProjectInput } from "@/types";

export const projectService = {
  async create(input: CreateProjectInput): Promise<Project> {
    return tauriInvoke<Project>("create_project", { input });
  },

  async get(id: string): Promise<Project | null> {
    return tauriInvoke<Project | null>("get_project", { id });
  },

  async getAll(): Promise<Project[]> {
    return tauriInvoke<Project[]>("get_all_projects");
  },

  async update(id: string, input: UpdateProjectInput): Promise<Project | null> {
    return tauriInvoke<Project | null>("update_project", { id, input });
  },

  async delete(id: string): Promise<boolean> {
    return tauriInvoke<boolean>("delete_project", { id });
  },

  // Playlist operations
  async savePlaylist(projectId: string, musicIds: string[]): Promise<void> {
    return tauriInvoke<void>("save_project_playlist", { projectId, musicIds });
  },

  async getPlaylist(projectId: string): Promise<string[]> {
    return tauriInvoke<string[]>("get_project_playlist", { projectId });
  },

  async addToPlaylist(projectId: string, musicId: string): Promise<void> {
    return tauriInvoke<void>("add_to_project_playlist", { projectId, musicId });
  },

  async removeFromPlaylist(projectId: string, musicId: string): Promise<void> {
    return tauriInvoke<void>("remove_from_project_playlist", { projectId, musicId });
  },

  async reorderPlaylist(projectId: string, fromIndex: number, toIndex: number): Promise<void> {
    return tauriInvoke<void>("reorder_project_playlist", { projectId, fromIndex, toIndex });
  },
};
