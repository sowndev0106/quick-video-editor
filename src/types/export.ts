// Export-related types

export type Resolution = "P480" | "P720" | "P1080" | "P1440" | "P4K";

export type AspectRatioHandling = "Crop" | "Letterbox" | "BlurBackground";

export type IntroPosition = "Start" | "AtTime" | "End";

export type LoopMode = "Auto" | "Fixed";

export type ExportStatus = "Pending" | "Running" | "Completed" | "Failed" | "Cancelled";

export interface ExportSettings {
  videoId: string;
  introId: string | null;
  musicIds: string[];
  outputPath: string;
  resolution: Resolution;
  bitrate: number;
  fps: number;
  introPosition: IntroPosition;
  introTimeMs: number | null;
  loopMode: LoopMode;
  loopCount: number | null;
  aspectRatioHandling: AspectRatioHandling;
}

export interface ExportProgress {
  jobId: string;
  status: ExportStatus;
  percent: number;
  currentStep: string;
  eta?: number; // seconds remaining
  outputPath?: string;
  error?: string;
}

export interface ExportJob {
  id: string;
  status: ExportStatus;
  progress: number;
  settings: ExportSettings;
  startedAt?: string;
  completedAt?: string;
  error?: string;
}

export interface ResolutionInfo {
  name: string;
  width: number;
  height: number;
  recommendedBitrate: number;
  recommendedAudioBitrate: number;
}

export const RESOLUTION_INFO: Record<Resolution, ResolutionInfo> = {
  P480: {
    name: "480p SD",
    width: 854,
    height: 480,
    recommendedBitrate: 2_500_000,
    recommendedAudioBitrate: 128_000,
  },
  P720: {
    name: "720p HD",
    width: 1280,
    height: 720,
    recommendedBitrate: 5_000_000,
    recommendedAudioBitrate: 192_000,
  },
  P1080: {
    name: "1080p Full HD",
    width: 1920,
    height: 1080,
    recommendedBitrate: 8_000_000,
    recommendedAudioBitrate: 256_000,
  },
  P1440: {
    name: "1440p 2K",
    width: 2560,
    height: 1440,
    recommendedBitrate: 16_000_000,
    recommendedAudioBitrate: 320_000,
  },
  P4K: {
    name: "4K UHD",
    width: 3840,
    height: 2160,
    recommendedBitrate: 40_000_000,
    recommendedAudioBitrate: 384_000,
  },
};

export const FPS_OPTIONS = [24, 30, 60] as const;

export const defaultExportSettings: Partial<ExportSettings> = {
  resolution: "P1080",
  fps: 30,
  aspectRatioHandling: "Crop",
  introPosition: "Start",
  loopMode: "Auto",
};
