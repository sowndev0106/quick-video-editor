use std::path::{Path, PathBuf};
use tokio::process::Command;
use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MediaInfo {
    pub duration_ms: i64,
    pub width: Option<i32>,
    pub height: Option<i32>,
    pub fps: Option<f64>,
    pub has_audio: bool,
    pub has_video: bool,
    pub has_alpha: bool,
    pub video_codec: Option<String>,
    pub audio_codec: Option<String>,
    pub sample_rate: Option<i32>,
    pub bitrate: Option<i32>,
}

#[derive(Debug, Deserialize)]
struct FFprobeOutput {
    format: Option<FFprobeFormat>,
    streams: Option<Vec<FFprobeStream>>,
}

#[derive(Debug, Deserialize)]
struct FFprobeFormat {
    duration: Option<String>,
    bit_rate: Option<String>,
}

#[derive(Debug, Deserialize)]
struct FFprobeStream {
    codec_type: Option<String>,
    codec_name: Option<String>,
    width: Option<i32>,
    height: Option<i32>,
    r_frame_rate: Option<String>,
    sample_rate: Option<String>,
    pix_fmt: Option<String>,
    tags: Option<FFprobeStreamTags>,
}

#[derive(Debug, Deserialize)]
struct FFprobeStreamTags {
    alpha_mode: Option<String>,
}

pub struct FFmpegService {
    ffmpeg_path: PathBuf,
    ffprobe_path: PathBuf,
}

impl FFmpegService {
    pub fn new() -> AppResult<Self> {
        // Try to find FFmpeg in PATH first
        let ffmpeg_path = which::which("ffmpeg")
            .unwrap_or_else(|_| PathBuf::from("ffmpeg"));

        let ffprobe_path = which::which("ffprobe")
            .unwrap_or_else(|_| PathBuf::from("ffprobe"));

        Ok(Self {
            ffmpeg_path,
            ffprobe_path,
        })
    }

    /// Get media information using ffprobe
    pub async fn probe(&self, file_path: &Path) -> AppResult<MediaInfo> {
        let output = Command::new(&self.ffprobe_path)
            .args([
                "-v", "quiet",
                "-print_format", "json",
                "-show_format",
                "-show_streams",
                file_path.to_str().unwrap(),
            ])
            .output()
            .await
            .map_err(|e| AppError::FFmpeg(format!("Failed to run ffprobe: {}", e)))?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(AppError::FFmpeg(format!("ffprobe failed: {}", stderr)));
        }

        let probe_output: FFprobeOutput = serde_json::from_slice(&output.stdout)
            .map_err(|e| AppError::FFmpeg(format!("Failed to parse ffprobe output: {}", e)))?;

        let mut info = MediaInfo {
            duration_ms: 0,
            width: None,
            height: None,
            fps: None,
            has_audio: false,
            has_video: false,
            has_alpha: false,
            video_codec: None,
            audio_codec: None,
            sample_rate: None,
            bitrate: None,
        };

        // Parse format info
        if let Some(format) = probe_output.format {
            if let Some(duration) = format.duration {
                if let Ok(secs) = duration.parse::<f64>() {
                    info.duration_ms = (secs * 1000.0) as i64;
                }
            }
            if let Some(bitrate) = format.bit_rate {
                if let Ok(br) = bitrate.parse::<i32>() {
                    info.bitrate = Some(br);
                }
            }
        }

        // Parse streams
        if let Some(streams) = probe_output.streams {
            for stream in streams {
                match stream.codec_type.as_deref() {
                    Some("video") => {
                        info.has_video = true;
                        info.width = stream.width;
                        info.height = stream.height;
                        info.video_codec = stream.codec_name;

                        // Parse frame rate
                        if let Some(r_frame_rate) = stream.r_frame_rate {
                            let parts: Vec<&str> = r_frame_rate.split('/').collect();
                            if parts.len() == 2 {
                                if let (Ok(num), Ok(den)) = (
                                    parts[0].parse::<f64>(),
                                    parts[1].parse::<f64>(),
                                ) {
                                    if den > 0.0 {
                                        info.fps = Some(num / den);
                                    }
                                }
                            }
                        }

                        // Check for alpha channel via pixel format
                        if let Some(ref pix_fmt) = stream.pix_fmt {
                            info.has_alpha = pix_fmt.contains("rgba") ||
                                pix_fmt.contains("yuva") ||
                                pix_fmt.contains("argb");
                        }

                        // Also check alpha_mode tag (used by VP9/WebM with alpha)
                        if let Some(ref tags) = stream.tags {
                            if let Some(ref alpha_mode) = tags.alpha_mode {
                                if alpha_mode == "1" {
                                    info.has_alpha = true;
                                }
                            }
                        }
                    }
                    Some("audio") => {
                        info.has_audio = true;
                        info.audio_codec = stream.codec_name;
                        if let Some(sr) = stream.sample_rate {
                            if let Ok(sample_rate) = sr.parse::<i32>() {
                                info.sample_rate = Some(sample_rate);
                            }
                        }
                    }
                    _ => {}
                }
            }
        }

        Ok(info)
    }

    /// Generate video thumbnail
    pub async fn generate_thumbnail(
        &self,
        video_path: &Path,
        output_path: &Path,
        timestamp_secs: f64,
    ) -> AppResult<()> {
        let output = Command::new(&self.ffmpeg_path)
            .args([
                "-ss", &timestamp_secs.to_string(),
                "-i", video_path.to_str().unwrap(),
                "-vframes", "1",
                "-q:v", "2",
                "-vf", "scale=320:-1",
                "-y",
                output_path.to_str().unwrap(),
            ])
            .output()
            .await
            .map_err(|e| AppError::FFmpeg(format!("Failed to run ffmpeg: {}", e)))?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(AppError::FFmpeg(format!("Failed to generate thumbnail: {}", stderr)));
        }

        Ok(())
    }

    /// Generate audio waveform data
    pub async fn generate_waveform(
        &self,
        audio_path: &Path,
        samples: usize,
    ) -> AppResult<Vec<f32>> {
        let output = Command::new(&self.ffmpeg_path)
            .args([
                "-i", audio_path.to_str().unwrap(),
                "-ac", "1",
                "-filter:a", &format!("aresample=8000,asetnsamples=n={}", samples),
                "-f", "f32le",
                "-",
            ])
            .output()
            .await
            .map_err(|e| AppError::FFmpeg(format!("Failed to run ffmpeg: {}", e)))?;

        if !output.status.success() {
            let stderr = String::from_utf8_lossy(&output.stderr);
            return Err(AppError::FFmpeg(format!("Failed to generate waveform: {}", stderr)));
        }

        let waveform: Vec<f32> = output.stdout
            .chunks_exact(4)
            .map(|chunk| f32::from_le_bytes(chunk.try_into().unwrap()))
            .collect();

        // Normalize and downsample if needed
        let max_val = waveform.iter().map(|v| v.abs()).fold(0.0f32, f32::max);
        let normalized: Vec<f32> = if max_val > 0.0 {
            waveform.iter().map(|v| v / max_val).collect()
        } else {
            waveform
        };

        Ok(normalized)
    }

    /// Check if a video has alpha channel
    pub async fn check_alpha_channel(&self, video_path: &Path) -> AppResult<bool> {
        let info = self.probe(video_path).await?;
        Ok(info.has_alpha)
    }

    /// Get video duration in milliseconds
    pub async fn get_video_duration(&self, video_path: &Path) -> AppResult<i64> {
        let info = self.probe(video_path).await?;
        Ok(info.duration_ms)
    }

    /// Get audio duration in milliseconds
    pub async fn get_audio_duration(&self, audio_path: &Path) -> AppResult<i64> {
        let info = self.probe(audio_path).await?;
        Ok(info.duration_ms)
    }
}

impl Default for FFmpegService {
    fn default() -> Self {
        Self::new().expect("Failed to create FFmpegService")
    }
}
