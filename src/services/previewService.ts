// Preview-related API calls
import { tauriInvoke } from "./tauri";
import type { PreviewSettings, PreviewResult, TimelineInfo } from "@/types";

export const previewService = {
  /**
   * Generate a preview video with the given settings.
   * Returns the preview result with path and timeline info.
   */
  async generatePreview(settings: PreviewSettings): Promise<PreviewResult> {
    return tauriInvoke<PreviewResult>("generate_preview", { settings });
  },

  /**
   * Cancel the current preview generation.
   */
  async cancelPreview(): Promise<void> {
    return tauriInvoke<void>("cancel_preview", {});
  },

  /**
   * Get timeline information without generating a preview.
   * Useful for showing the timeline visualization before generating.
   */
  async getTimeline(settings: PreviewSettings): Promise<TimelineInfo> {
    return tauriInvoke<TimelineInfo>("get_preview_timeline", { settings });
  },

  /**
   * Clean up all cached preview files.
   * Returns the number of bytes cleaned.
   */
  async cleanupPreviews(): Promise<number> {
    return tauriInvoke<number>("cleanup_previews", {});
  },

  /**
   * Check if a cached preview exists for the given settings.
   */
  async hasCachedPreview(settings: PreviewSettings): Promise<boolean> {
    return tauriInvoke<boolean>("has_cached_preview", { settings });
  },
};
