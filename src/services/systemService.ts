// System-related API calls
import { tauriInvoke } from "./tauri";

export interface DiskSpaceInfo {
  path: string;
  total_bytes: number;
  available_bytes: number;
  used_bytes: number;
  usage_percent: number;
}

export interface SystemInfo {
  os: string;
  arch: string;
  ffmpeg_available: boolean;
}

export const systemService = {
  async checkDiskSpace(path: string): Promise<DiskSpaceInfo> {
    return tauriInvoke<DiskSpaceInfo>("check_disk_space", { path });
  },

  async checkExportSpace(outputPath: string, estimatedSize: number): Promise<boolean> {
    return tauriInvoke<boolean>("check_export_space", { outputPath, estimatedSize });
  },

  async getSystemInfo(): Promise<SystemInfo> {
    return tauriInvoke<SystemInfo>("get_system_info");
  },

  async openInExplorer(path: string): Promise<void> {
    return tauriInvoke<void>("open_in_explorer", { path });
  },

  async revealInExplorer(path: string): Promise<void> {
    return tauriInvoke<void>("reveal_in_explorer", { path });
  },
};

// Utility functions
export function formatBytes(bytes: number, decimals = 2): string {
  if (bytes === 0) return "0 Bytes";

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB", "PB"];

  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

export function hasEnoughSpace(available: number, required: number, bufferPercent = 10): boolean {
  const requiredWithBuffer = required * (1 + bufferPercent / 100);
  return available >= requiredWithBuffer;
}
