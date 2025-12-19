// Project-related types
import type { ExportSettings } from "./export";

export interface Project {
  id: string;
  name: string;
  videoId: string | null;
  introId: string | null;
  playlist: string[]; // Music track IDs in order
  exportSettings: ExportSettings | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectInput {
  name: string;
  videoId?: string | null;
  introId?: string | null;
  playlist?: string[];
  exportSettings?: ExportSettings | null;
}

export interface UpdateProjectInput {
  name?: string;
  videoId?: string | null;
  introId?: string | null;
  playlist?: string[];
  exportSettings?: ExportSettings | null;
}
