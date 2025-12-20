use std::collections::hash_map::DefaultHasher;
use std::hash::{Hash, Hasher};
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::process::Command;
use tokio::sync::mpsc;
use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};
use crate::models::export::{AspectRatioHandling, IntroPosition, LoopMode};
use crate::services::export::{IntroInfo, MusicInfo, VideoInfo};

/// Preview generation settings (subset of ExportSettings for preview)
#[derive(Debug, Clone, Serialize, Deserialize, Hash)]
#[serde(rename_all = "camelCase")]
pub struct PreviewSettings {
    pub video_id: String,
    pub intro_id: Option<String>,
    pub music_ids: Vec<String>,
    pub intro_position: IntroPosition,
    pub intro_time_ms: Option<i64>,
    pub loop_mode: LoopMode,
    pub loop_count: Option<u32>,
    pub aspect_ratio_handling: AspectRatioHandling,
    /// Maximum preview duration in milliseconds (default: 5 minutes = 300000ms)
    pub max_duration_ms: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum PreviewStatus {
    Pending,
    Generating,
    Ready,
    Failed,
    Cancelled,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreviewProgress {
    pub preview_id: String,
    pub status: PreviewStatus,
    pub percent: f64,
    pub current_step: String,
    pub error: Option<String>,
    pub preview_path: Option<String>,
}

/// Preview generation result with timeline info
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PreviewResult {
    pub preview_id: String,
    pub preview_path: String,
    pub duration_ms: i64,
    pub timeline: TimelineInfo,
}

/// Timeline visualization data
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TimelineInfo {
    pub total_duration_ms: i64,
    pub video_duration_ms: i64,
    pub video_loop_count: i32,
    pub intro_start_ms: Option<i64>,
    pub intro_end_ms: Option<i64>,
    pub music_segments: Vec<MusicSegment>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicSegment {
    pub track_id: String,
    pub track_name: String,
    pub start_ms: i64,
    pub end_ms: i64,
    pub duration_ms: i64,
}

// Make IntroPosition and other enums hashable for settings hash
impl Hash for IntroPosition {
    fn hash<H: Hasher>(&self, state: &mut H) {
        match self {
            IntroPosition::Start => 0u8.hash(state),
            IntroPosition::Custom => 1u8.hash(state),
        }
    }
}

impl Hash for LoopMode {
    fn hash<H: Hasher>(&self, state: &mut H) {
        match self {
            LoopMode::Auto => 0u8.hash(state),
            LoopMode::Fixed => 1u8.hash(state),
        }
    }
}

impl Hash for AspectRatioHandling {
    fn hash<H: Hasher>(&self, state: &mut H) {
        match self {
            AspectRatioHandling::Crop => 0u8.hash(state),
            AspectRatioHandling::Letterbox => 1u8.hash(state),
            AspectRatioHandling::BlurBackground => 2u8.hash(state),
        }
    }
}

pub struct PreviewService {
    cancel_flag: Arc<AtomicBool>,
}

impl PreviewService {
    pub fn new() -> Self {
        Self {
            cancel_flag: Arc::new(AtomicBool::new(false)),
        }
    }

    pub fn with_cancel_flag(cancel_flag: Arc<AtomicBool>) -> Self {
        Self { cancel_flag }
    }

    /// Get the preview cache directory
    fn get_cache_dir() -> AppResult<PathBuf> {
        let cache_dir = dirs::cache_dir()
            .ok_or_else(|| AppError::Path("Cannot find cache directory".to_string()))?
            .join("quick-video-editor")
            .join("previews");

        if !cache_dir.exists() {
            std::fs::create_dir_all(&cache_dir)?;
        }

        Ok(cache_dir)
    }

    /// Generate a hash for the preview settings to enable caching
    fn settings_hash(settings: &PreviewSettings) -> String {
        let mut hasher = DefaultHasher::new();
        settings.hash(&mut hasher);
        format!("{:x}", hasher.finish())
    }

    /// Get the preview file path for given settings
    pub fn get_preview_path(settings: &PreviewSettings) -> AppResult<PathBuf> {
        let cache_dir = Self::get_cache_dir()?;
        let hash = Self::settings_hash(settings);
        Ok(cache_dir.join(format!("preview_{}.mp4", hash)))
    }

    /// Check if a cached preview exists for the given settings
    pub fn has_cached_preview(settings: &PreviewSettings) -> AppResult<bool> {
        let preview_path = Self::get_preview_path(settings)?;
        Ok(preview_path.exists())
    }

    /// Calculate timeline information from settings and media info
    pub fn calculate_timeline(
        settings: &PreviewSettings,
        video: &VideoInfo,
        intro: Option<&IntroInfo>,
        music_tracks: &[(String, String, MusicInfo)], // (id, name, info)
        max_duration_ms: i64,
    ) -> TimelineInfo {
        // Calculate total audio duration
        let total_audio_duration_ms: i64 = music_tracks.iter().map(|(_, _, m)| m.duration_ms).sum();

        // Calculate actual preview duration (limited by max_duration_ms)
        let target_duration_ms = match settings.loop_mode {
            LoopMode::Auto => total_audio_duration_ms.min(max_duration_ms),
            LoopMode::Fixed => {
                let fixed_duration = settings
                    .loop_count
                    .map(|c| c as i64 * video.duration_ms)
                    .unwrap_or(total_audio_duration_ms);
                fixed_duration.min(max_duration_ms)
            }
        };

        // Calculate video loop count
        let video_loop_count = if video.duration_ms > 0 {
            ((target_duration_ms as f64) / (video.duration_ms as f64)).ceil() as i32
        } else {
            1
        };

        // Calculate intro timing
        let (intro_start_ms, intro_end_ms) = if let Some(intro) = intro {
            let start = match settings.intro_position {
                IntroPosition::Start => 0,
                IntroPosition::Custom => settings.intro_time_ms.unwrap_or(0),
            };
            (Some(start), Some(start + intro.duration_ms))
        } else {
            (None, None)
        };

        // Calculate music segments
        let mut music_segments = Vec::new();
        let mut current_time = 0i64;
        for (id, name, track) in music_tracks {
            let segment_duration = track.duration_ms.min(target_duration_ms - current_time);
            if segment_duration > 0 {
                music_segments.push(MusicSegment {
                    track_id: id.clone(),
                    track_name: name.clone(),
                    start_ms: current_time,
                    end_ms: current_time + segment_duration,
                    duration_ms: segment_duration,
                });
                current_time += segment_duration;
            }
            if current_time >= target_duration_ms {
                break;
            }
        }

        TimelineInfo {
            total_duration_ms: target_duration_ms,
            video_duration_ms: video.duration_ms,
            video_loop_count,
            intro_start_ms,
            intro_end_ms,
            music_segments,
        }
    }

    /// Build FFmpeg filter complex for preview (480p, fast encoding)
    fn build_preview_filter_complex(
        &self,
        video: &VideoInfo,
        intro: Option<&IntroInfo>,
        music_tracks: &[MusicInfo],
        settings: &PreviewSettings,
        preview_duration_ms: i64,
    ) -> AppResult<(String, Vec<String>)> {
        // Preview settings: 480p resolution
        let output_width: u32 = 854;
        let output_height: u32 = 480;
        let fps: u32 = 30;

        let mut filter_parts: Vec<String> = Vec::new();
        let mut input_args: Vec<String> = Vec::new();

        // Input 0: Background video
        input_args.push("-stream_loop".to_string());
        input_args.push("-1".to_string());
        input_args.push("-i".to_string());
        input_args.push(video.path.clone());

        let mut input_index = 1;
        let intro_input_index: Option<usize>;

        // Input 1 (optional): Intro video
        if let Some(intro) = intro {
            intro_input_index = Some(input_index);
            // For WebM VP9 with alpha, we need to specify the decoder explicitly
            // otherwise FFmpeg won't decode the alpha channel properly
            if intro.has_alpha && intro.path.to_lowercase().ends_with(".webm") {
                input_args.push("-c:v".to_string());
                input_args.push("libvpx-vp9".to_string());
            }
            input_args.push("-i".to_string());
            input_args.push(intro.path.clone());
            input_index += 1;
        } else {
            intro_input_index = None;
        }

        // Input N+: Music tracks
        let music_start_index = input_index;
        for track in music_tracks {
            input_args.push("-i".to_string());
            input_args.push(track.path.clone());
            input_index += 1;
        }

        let preview_duration_secs = preview_duration_ms as f64 / 1000.0;

        // Build video filter chain
        let video_filter = self.build_video_filter(
            0,
            video,
            output_width,
            output_height,
            &settings.aspect_ratio_handling,
            fps,
        );

        filter_parts.push(video_filter);

        // Apply duration limit to video
        filter_parts.push(format!(
            "[v0]trim=duration={},setpts=PTS-STARTPTS[vmain]",
            preview_duration_secs
        ));

        // Handle intro overlay if present
        if let Some(intro_idx) = intro_input_index {
            let intro = intro.unwrap();
            let intro_filter = self.build_intro_filter(
                intro_idx,
                intro,
                output_width,
                output_height,
                fps,
            );
            filter_parts.push(intro_filter);

            // Overlay intro at the specified position
            let intro_delay_ms = match settings.intro_position {
                IntroPosition::Start => 0,
                IntroPosition::Custom => settings.intro_time_ms.unwrap_or(0),
            };

            let intro_delay_secs = intro_delay_ms as f64 / 1000.0;
            let intro_end_secs = intro_delay_secs + (intro.duration_ms as f64 / 1000.0);

            // For intro with alpha channel, we need to:
            // 1. Convert vmain to format that supports alpha for proper blending
            // 2. Use overlay with proper alpha handling
            if intro.has_alpha {
                filter_parts.push(format!(
                    "[vmain]format=yuva420p[vmain_alpha];[vmain_alpha][vintro]overlay=enable='between(t,{},{})':eof_action=pass:format=auto[vfinal_alpha];[vfinal_alpha]format=yuv420p[vfinal]",
                    intro_delay_secs,
                    intro_end_secs
                ));
            } else {
                filter_parts.push(format!(
                    "[vmain][vintro]overlay=enable='between(t,{},{})':eof_action=pass[vfinal]",
                    intro_delay_secs,
                    intro_end_secs
                ));
            }
        }

        // Build audio filter chain - concatenate all music tracks
        if !music_tracks.is_empty() {
            let audio_inputs: Vec<String> = (music_start_index..input_index)
                .map(|i| format!("[{}:a]", i))
                .collect();

            filter_parts.push(format!(
                "{}concat=n={}:v=0:a=1[afinal]",
                audio_inputs.join(""),
                music_tracks.len()
            ));
        }

        // Join with semicolon - FFmpeg filter_complex separator
        let filter_complex = filter_parts.join(";");

        Ok((filter_complex, input_args))
    }

    fn build_video_filter(
        &self,
        input_index: usize,
        video: &VideoInfo,
        output_width: u32,
        output_height: u32,
        aspect_handling: &AspectRatioHandling,
        fps: u32,
    ) -> String {
        let output_aspect = output_width as f64 / output_height as f64;
        let video_aspect = video.width as f64 / video.height as f64;

        match aspect_handling {
            AspectRatioHandling::Crop => {
                if video_aspect > output_aspect {
                    let new_width = (video.height as f64 * output_aspect) as i32;
                    format!(
                        "[{}:v]crop={}:{}:(iw-{})/2:0,scale={}:{},fps={}[v0]",
                        input_index, new_width, video.height, new_width,
                        output_width, output_height, fps
                    )
                } else {
                    let new_height = (video.width as f64 / output_aspect) as i32;
                    format!(
                        "[{}:v]crop={}:{}:0:(ih-{})/2,scale={}:{},fps={}[v0]",
                        input_index, video.width, new_height, new_height,
                        output_width, output_height, fps
                    )
                }
            }
            AspectRatioHandling::Letterbox => {
                format!(
                    "[{}:v]scale={}:{}:force_original_aspect_ratio=decrease,pad={}:{}:(ow-iw)/2:(oh-ih)/2:black,fps={}[v0]",
                    input_index, output_width, output_height, output_width, output_height, fps
                )
            }
            AspectRatioHandling::BlurBackground => {
                format!(
                    "[{}:v]split=2[bg][fg];\
                    [bg]scale={}:{},boxblur=30:5[bgblur];\
                    [fg]scale={}:{}:force_original_aspect_ratio=decrease[fgscaled];\
                    [bgblur][fgscaled]overlay=(W-w)/2:(H-h)/2,fps={}[v0]",
                    input_index,
                    output_width, output_height,
                    output_width, output_height,
                    fps
                )
            }
        }
    }

    fn build_intro_filter(
        &self,
        input_index: usize,
        intro: &IntroInfo,
        output_width: u32,
        output_height: u32,
        fps: u32,
    ) -> String {
        if intro.has_alpha {
            // If intro has alpha channel (WebM VP9 with alpha), use colorkey to remove black background
            // This handles videos exported from software that encode black as transparent
            // colorkey: color=black, similarity=0.1 (10%), blend=0.1 (soft edges)
            format!(
                "[{}:v]scale={}:{},fps={},colorkey=black:0.1:0.1,format=yuva420p[vintro]",
                input_index, output_width, output_height, fps
            )
        } else {
            format!(
                "[{}:v]scale={}:{},fps={}[vintro]",
                input_index, output_width, output_height, fps
            )
        }
    }

    /// Generate preview video with progress updates
    pub async fn generate_preview(
        &self,
        settings: &PreviewSettings,
        video: &VideoInfo,
        intro: Option<&IntroInfo>,
        music_tracks: &[MusicInfo],
        progress_sender: mpsc::Sender<PreviewProgress>,
    ) -> AppResult<PreviewResult> {
        let preview_id = uuid::Uuid::new_v4().to_string();
        let preview_path = Self::get_preview_path(settings)?;

        // Check if cached preview exists
        if preview_path.exists() {
            tracing::info!("Using cached preview: {:?}", preview_path);

            // Calculate timeline info
            let max_duration_ms = settings.max_duration_ms.unwrap_or(300_000); // 5 minutes default
            let total_audio_duration_ms: i64 = music_tracks.iter().map(|m| m.duration_ms).sum();
            let preview_duration_ms = total_audio_duration_ms.min(max_duration_ms);

            // Create timeline with placeholder names (we don't have track names in MusicInfo)
            let music_track_info: Vec<(String, String, MusicInfo)> = music_tracks
                .iter()
                .enumerate()
                .map(|(i, m)| (format!("track_{}", i), format!("Track {}", i + 1), m.clone()))
                .collect();

            let timeline = Self::calculate_timeline(
                settings,
                video,
                intro,
                &music_track_info,
                max_duration_ms,
            );

            let _ = progress_sender.send(PreviewProgress {
                preview_id: preview_id.clone(),
                status: PreviewStatus::Ready,
                percent: 100.0,
                current_step: "Preview ready (cached)".to_string(),
                error: None,
                preview_path: Some(preview_path.to_string_lossy().to_string()),
            }).await;

            return Ok(PreviewResult {
                preview_id,
                preview_path: preview_path.to_string_lossy().to_string(),
                duration_ms: preview_duration_ms,
                timeline,
            });
        }

        // Calculate preview duration
        let max_duration_ms = settings.max_duration_ms.unwrap_or(300_000); // 5 minutes default
        let total_audio_duration_ms: i64 = music_tracks.iter().map(|m| m.duration_ms).sum();

        if total_audio_duration_ms == 0 {
            return Err(AppError::Export("No music tracks provided".to_string()));
        }

        let preview_duration_ms = total_audio_duration_ms.min(max_duration_ms);

        // Send initial progress
        let _ = progress_sender.send(PreviewProgress {
            preview_id: preview_id.clone(),
            status: PreviewStatus::Generating,
            percent: 0.0,
            current_step: "Building preview filters...".to_string(),
            error: None,
            preview_path: None,
        }).await;

        // Build filter complex
        let (filter_complex, input_args) = self.build_preview_filter_complex(
            video, intro, music_tracks, settings, preview_duration_ms
        )?;

        let preview_duration_secs = preview_duration_ms as f64 / 1000.0;

        // Build FFmpeg command
        let ffmpeg_path = which::which("ffmpeg")
            .unwrap_or_else(|_| PathBuf::from("ffmpeg"));

        let mut cmd = Command::new(&ffmpeg_path);
        cmd.args(&input_args);
        cmd.args(["-filter_complex", &filter_complex]);

        // Determine output maps
        let final_video_label = if intro.is_some() { "vfinal" } else { "vmain" };
        cmd.args(["-map", &format!("[{}]", final_video_label)]);

        if !music_tracks.is_empty() {
            cmd.args(["-map", "[afinal]"]);
        }

        // Preview-optimized output settings (fast encoding, lower quality)
        cmd.args([
            "-c:v", "libx264",
            "-preset", "ultrafast",  // Fast encoding for preview
            "-crf", "28",            // Lower quality for speed
            "-profile:v", "baseline", // Use baseline profile for maximum compatibility
            "-level", "3.0",         // H.264 level for compatibility
            "-pix_fmt", "yuv420p",   // Ensure compatibility with browsers/players
            "-movflags", "+faststart", // Enable fast start for streaming
            "-c:a", "aac",
            "-b:a", "128k",          // Lower audio bitrate
            "-ar", "44100",          // Standard audio sample rate
            "-t", &preview_duration_secs.to_string(),
            "-y",                    // Overwrite output
            "-progress", "pipe:1",
        ]);
        cmd.arg(preview_path.to_string_lossy().to_string());

        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        tracing::info!("FFmpeg filter_complex: {}", filter_complex);

        let _ = progress_sender.send(PreviewProgress {
            preview_id: preview_id.clone(),
            status: PreviewStatus::Generating,
            percent: 1.0,
            current_step: "Starting FFmpeg...".to_string(),
            error: None,
            preview_path: None,
        }).await;

        let mut child = cmd.spawn()
            .map_err(|e| AppError::FFmpeg(format!("Failed to spawn FFmpeg: {}", e)))?;

        let stdout = child.stdout.take()
            .ok_or_else(|| AppError::FFmpeg("Failed to capture stdout".to_string()))?;

        let stderr = child.stderr.take()
            .ok_or_else(|| AppError::FFmpeg("Failed to capture stderr".to_string()))?;

        // Spawn a task to read stderr
        let stderr_handle = tauri::async_runtime::spawn(async move {
            let mut stderr_reader = BufReader::new(stderr);
            let mut stderr_output = String::new();
            let _ = tokio::io::AsyncReadExt::read_to_string(&mut stderr_reader, &mut stderr_output).await;
            stderr_output
        });

        let mut reader = BufReader::new(stdout).lines();
        let cancel_flag = self.cancel_flag.clone();
        let total_duration_us = (preview_duration_ms * 1000) as f64;

        // Parse FFmpeg progress output
        while let Some(line) = reader.next_line().await.map_err(|e| AppError::FFmpeg(e.to_string()))? {
            // Check for cancellation
            if cancel_flag.load(Ordering::Relaxed) {
                child.kill().await.ok();
                // Clean up partial file
                if preview_path.exists() {
                    std::fs::remove_file(&preview_path).ok();
                }
                let _ = progress_sender.send(PreviewProgress {
                    preview_id: preview_id.clone(),
                    status: PreviewStatus::Cancelled,
                    percent: 0.0,
                    current_step: "Preview cancelled".to_string(),
                    error: None,
                    preview_path: None,
                }).await;
                return Err(AppError::Export("Preview cancelled by user".to_string()));
            }

            // Parse progress line
            if line.starts_with("out_time_us=") {
                if let Ok(time_us) = line.trim_start_matches("out_time_us=").parse::<f64>() {
                    let percent = (time_us / total_duration_us * 100.0).min(99.0);

                    let _ = progress_sender.send(PreviewProgress {
                        preview_id: preview_id.clone(),
                        status: PreviewStatus::Generating,
                        percent,
                        current_step: format!("Generating: {:.1}%", percent),
                        error: None,
                        preview_path: None,
                    }).await;
                }
            }
        }

        // Wait for FFmpeg to finish
        let status = child.wait().await
            .map_err(|e| AppError::FFmpeg(format!("FFmpeg process error: {}", e)))?;

        // Get stderr output
        let stderr_output = stderr_handle.await.unwrap_or_default();
        if !stderr_output.is_empty() {
            tracing::debug!("FFmpeg stderr: {}", stderr_output);
        }

        if status.success() {
            // Create timeline info with placeholder names
            let music_track_info: Vec<(String, String, MusicInfo)> = music_tracks
                .iter()
                .enumerate()
                .map(|(i, m)| (format!("track_{}", i), format!("Track {}", i + 1), m.clone()))
                .collect();

            let timeline = Self::calculate_timeline(
                settings,
                video,
                intro,
                &music_track_info,
                max_duration_ms,
            );

            let _ = progress_sender.send(PreviewProgress {
                preview_id: preview_id.clone(),
                status: PreviewStatus::Ready,
                percent: 100.0,
                current_step: "Preview ready".to_string(),
                error: None,
                preview_path: Some(preview_path.to_string_lossy().to_string()),
            }).await;

            Ok(PreviewResult {
                preview_id,
                preview_path: preview_path.to_string_lossy().to_string(),
                duration_ms: preview_duration_ms,
                timeline,
            })
        } else {
            // Extract the last few lines of stderr for error message
            let error_lines: Vec<&str> = stderr_output.lines().rev().take(5).collect();
            let error_detail = error_lines.into_iter().rev().collect::<Vec<_>>().join("\n");
            let error_msg = if error_detail.is_empty() {
                "FFmpeg preview generation failed".to_string()
            } else {
                format!("FFmpeg failed: {}", error_detail)
            };
            tracing::error!("FFmpeg preview failed: {}", error_msg);
            let _ = progress_sender.send(PreviewProgress {
                preview_id: preview_id.clone(),
                status: PreviewStatus::Failed,
                percent: 0.0,
                current_step: "Preview failed".to_string(),
                error: Some(error_msg.clone()),
                preview_path: None,
            }).await;
            Err(AppError::FFmpeg(error_msg))
        }
    }

    /// Cancel ongoing preview generation
    pub fn cancel(&self) {
        self.cancel_flag.store(true, Ordering::Relaxed);
    }

    /// Reset cancel flag for new preview
    pub fn reset_cancel(&self) {
        self.cancel_flag.store(false, Ordering::Relaxed);
    }

    /// Clean up all cached previews
    pub fn cleanup_all_previews() -> AppResult<u64> {
        let cache_dir = Self::get_cache_dir()?;
        let mut cleaned_bytes: u64 = 0;

        if let Ok(entries) = std::fs::read_dir(&cache_dir) {
            for entry in entries.flatten() {
                if let Ok(metadata) = entry.metadata() {
                    if metadata.is_file() && entry.path().extension().map(|e| e == "mp4").unwrap_or(false) {
                        cleaned_bytes += metadata.len();
                        std::fs::remove_file(entry.path()).ok();
                    }
                }
            }
        }

        Ok(cleaned_bytes)
    }

    /// Clean up a specific preview by settings
    pub fn cleanup_preview(settings: &PreviewSettings) -> AppResult<bool> {
        let preview_path = Self::get_preview_path(settings)?;
        if preview_path.exists() {
            std::fs::remove_file(&preview_path)?;
            Ok(true)
        } else {
            Ok(false)
        }
    }
}

impl Default for PreviewService {
    fn default() -> Self {
        Self::new()
    }
}
