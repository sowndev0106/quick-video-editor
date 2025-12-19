// Video-related API calls
import { tauriInvoke } from "./tauri";
import { Video, Intro } from "@/types";

export const videoService = {
  // Video operations
  async importVideo(filePath: string): Promise<Video> {
    return tauriInvoke<Video>("import_video", { filePath });
  },

  async getAllVideos(): Promise<Video[]> {
    return tauriInvoke<Video[]>("get_all_videos");
  },

  async getVideo(id: string): Promise<Video | null> {
    return tauriInvoke<Video | null>("get_video", { id });
  },

  async deleteVideo(id: string): Promise<void> {
    return tauriInvoke<void>("delete_video", { id });
  },

  // Intro operations
  async importIntro(filePath: string): Promise<Intro> {
    return tauriInvoke<Intro>("import_intro", { filePath });
  },

  async getAllIntros(): Promise<Intro[]> {
    return tauriInvoke<Intro[]>("get_all_intros");
  },

  async getIntro(id: string): Promise<Intro | null> {
    return tauriInvoke<Intro | null>("get_intro", { id });
  },

  async deleteIntro(id: string): Promise<void> {
    return tauriInvoke<void>("delete_intro", { id });
  },

  async checkIntroTransparency(filePath: string): Promise<boolean> {
    return tauriInvoke<boolean>("check_intro_transparency", { filePath });
  },
};
