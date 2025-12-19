import { open, save } from "@tauri-apps/plugin-dialog";

export interface FileFilter {
  name: string;
  extensions: string[];
}

const VIDEO_FILTERS: FileFilter[] = [
  { name: "Video Files", extensions: ["mp4", "mov", "avi", "mkv", "webm", "m4v"] },
  { name: "All Files", extensions: ["*"] },
];

const AUDIO_FILTERS: FileFilter[] = [
  { name: "Audio Files", extensions: ["mp3", "wav", "flac", "aac", "ogg", "m4a", "wma"] },
  { name: "All Files", extensions: ["*"] },
];

const INTRO_FILTERS: FileFilter[] = [
  { name: "Video Files", extensions: ["mp4", "mov", "webm", "mkv"] },
  { name: "All Files", extensions: ["*"] },
];

const EXPORT_FILTERS: FileFilter[] = [
  { name: "MP4 Video", extensions: ["mp4"] },
  { name: "WebM Video", extensions: ["webm"] },
  { name: "MOV Video", extensions: ["mov"] },
];

export const fileService = {
  /**
   * Open file dialog for selecting video files
   */
  async openVideoDialog(multiple = false): Promise<string | string[] | null> {
    const result = await open({
      multiple,
      filters: VIDEO_FILTERS,
      title: "Select Video File",
    });
    return result;
  },

  /**
   * Open file dialog for selecting audio files
   */
  async openAudioDialog(multiple = true): Promise<string | string[] | null> {
    const result = await open({
      multiple,
      filters: AUDIO_FILTERS,
      title: "Select Audio Files",
    });
    return result;
  },

  /**
   * Open file dialog for selecting intro files
   */
  async openIntroDialog(): Promise<string | null> {
    const result = await open({
      multiple: false,
      filters: INTRO_FILTERS,
      title: "Select Intro Video",
    });
    return result as string | null;
  },

  /**
   * Open folder dialog for selecting a directory
   */
  async openFolderDialog(title = "Select Folder"): Promise<string | null> {
    const result = await open({
      directory: true,
      multiple: false,
      title,
    });
    return result as string | null;
  },

  /**
   * Open save dialog for export output
   */
  async saveExportDialog(defaultName = "output.mp4"): Promise<string | null> {
    const result = await save({
      filters: EXPORT_FILTERS,
      title: "Save Video As",
      defaultPath: defaultName,
    });
    return result;
  },

  /**
   * Open file dialog for selecting any file
   */
  async openFileDialog(
    options: {
      multiple?: boolean;
      filters?: FileFilter[];
      title?: string;
    } = {}
  ): Promise<string | string[] | null> {
    const result = await open({
      multiple: options.multiple ?? false,
      filters: options.filters,
      title: options.title ?? "Select File",
    });
    return result;
  },

  /**
   * Open save dialog with custom filters
   */
  async saveDialog(
    options: {
      filters?: FileFilter[];
      title?: string;
      defaultPath?: string;
    } = {}
  ): Promise<string | null> {
    const result = await save({
      filters: options.filters,
      title: options.title ?? "Save File",
      defaultPath: options.defaultPath,
    });
    return result;
  },
};
