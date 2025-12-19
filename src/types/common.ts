// Common types used across the application

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}

export interface FilterOptions {
  search?: string;
  categoryIds?: string[];
  categoryFilterMode?: "AND" | "OR";
  sortBy?: string;
  sortOrder?: "asc" | "desc";
  durationRange?: [number, number];
}

export type LoadingState = "idle" | "loading" | "success" | "error";

export interface ApiError {
  message: string;
  code?: string;
}
