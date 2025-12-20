// Preview-related types

import type { AspectRatioHandling, IntroPosition, LoopMode } from "./export";

export type PreviewStatus =
  | "pending"
  | "generating"
  | "ready"
  | "failed"
  | "cancelled";

export interface PreviewSettings {
  videoId: string;
  introId: string | null;
  musicIds: string[];
  introPosition: IntroPosition;
  introTimeMs: number | null;
  loopMode: LoopMode;
  loopCount: number | null;
  aspectRatioHandling: AspectRatioHandling;
  /** Maximum preview duration in milliseconds (default: 5 minutes = 300000ms) */
  maxDurationMs?: number;
}

export interface PreviewProgress {
  previewId: string;
  status: PreviewStatus;
  percent: number;
  currentStep: string;
  error?: string;
  previewPath?: string;
}

export interface MusicSegment {
  trackId: string;
  trackName: string;
  startMs: number;
  endMs: number;
  durationMs: number;
}

export interface TimelineInfo {
  totalDurationMs: number;
  videoDurationMs: number;
  videoLoopCount: number;
  introStartMs: number | null;
  introEndMs: number | null;
  musicSegments: MusicSegment[];
}

export interface PreviewResult {
  previewId: string;
  previewPath: string;
  durationMs: number;
  timeline: TimelineInfo;
}

/** Default max preview duration: 5 minutes */
export const DEFAULT_MAX_PREVIEW_DURATION_MS = 300_000;
