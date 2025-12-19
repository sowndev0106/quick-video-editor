// File validation utilities

const VIDEO_EXTENSIONS = ["mp4", "mov", "avi", "mkv", "webm"];
const AUDIO_EXTENSIONS = ["mp3", "wav", "flac", "aac", "ogg", "m4a"];
const INTRO_EXTENSIONS = ["webm", "mov"]; // Formats that support alpha channel

/**
 * Validate if file is a supported video format
 */
export function isValidVideoFile(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  return VIDEO_EXTENSIONS.includes(ext);
}

/**
 * Validate if file is a supported audio format
 */
export function isValidAudioFile(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  return AUDIO_EXTENSIONS.includes(ext);
}

/**
 * Validate if file is a supported intro format (with alpha support)
 */
export function isValidIntroFile(fileName: string): boolean {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  return INTRO_EXTENSIONS.includes(ext);
}

/**
 * Get supported video extensions
 */
export function getSupportedVideoExtensions(): string[] {
  return VIDEO_EXTENSIONS;
}

/**
 * Get supported audio extensions
 */
export function getSupportedAudioExtensions(): string[] {
  return AUDIO_EXTENSIONS;
}

/**
 * Get supported intro extensions
 */
export function getSupportedIntroExtensions(): string[] {
  return INTRO_EXTENSIONS;
}

/**
 * Get file filter for native dialog
 */
export function getVideoFileFilter(): { name: string; extensions: string[] } {
  return { name: "Video Files", extensions: VIDEO_EXTENSIONS };
}

export function getAudioFileFilter(): { name: string; extensions: string[] } {
  return { name: "Audio Files", extensions: AUDIO_EXTENSIONS };
}

export function getIntroFileFilter(): { name: string; extensions: string[] } {
  return { name: "Video Files (Alpha)", extensions: INTRO_EXTENSIONS };
}
