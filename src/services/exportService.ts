// Export-related API calls
import { tauriInvoke } from "./tauri";
import type { ExportSettings } from "@/types";

export interface BatchExportInput {
  settingsList: ExportSettings[];
}

export const exportService = {
  async startExport(settings: ExportSettings): Promise<string> {
    return tauriInvoke<string>("start_export", { settings });
  },

  async cancelExport(jobId: string): Promise<void> {
    return tauriInvoke<void>("cancel_export", { jobId });
  },

  async estimateSize(settings: ExportSettings): Promise<number> {
    return tauriInvoke<number>("estimate_export_size", { settings });
  },

  async cleanupJob(jobId: string): Promise<void> {
    return tauriInvoke<void>("cleanup_export_job", { jobId });
  },

  async batchExport(input: BatchExportInput): Promise<string> {
    return tauriInvoke<string>("batch_export", { input });
  },
};
