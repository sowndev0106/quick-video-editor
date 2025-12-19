// Video-related types

export interface Video {
  id: string;
  name: string;
  filePath: string;
  durationMs: number;
  width: number;
  height: number;
  fps: number;
  fileSize: number;
  thumbnailPath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Intro {
  id: string;
  name: string;
  filePath: string;
  durationMs: number;
  width: number;
  height: number;
  hasAlpha: boolean;
  thumbnailPath?: string;
  createdAt: string;
  updatedAt: string;
}

export interface VideoImportResult {
  success: boolean;
  video?: Video;
  error?: string;
}

export interface IntroImportResult {
  success: boolean;
  intro?: Intro;
  error?: string;
  hasTransparencyWarning?: boolean;
}
