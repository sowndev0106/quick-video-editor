use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tokio::process::Command;
use tokio::io::{AsyncBufReadExt, BufReader};
use tokio::sync::mpsc;
use serde::{Deserialize, Serialize};
use crate::error::{AppError, AppResult};
use crate::models::export::{
    AspectRatioHandling, ExportProgress, ExportSettings, ExportStatus, IntroPosition, LoopMode,
};
use crate::services::FFmpegService;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VideoInfo {
    pub path: String,
    pub duration_ms: i64,
    pub width: i32,
    pub height: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct IntroInfo {
    pub path: String,
    pub duration_ms: i64,
    pub has_alpha: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MusicInfo {
    pub path: String,
    pub duration_ms: i64,
}

pub struct ExportService {
    #[allow(dead_code)]
    ffmpeg_service: FFmpegService,
    cancel_flag: Arc<AtomicBool>,
}

impl ExportService {
    pub fn new() -> AppResult<Self> {
        Ok(Self {
            ffmpeg_service: FFmpegService::new()?,
            cancel_flag: Arc::new(AtomicBool::new(false)),
        })
    }

    pub fn with_cancel_flag(cancel_flag: Arc<AtomicBool>) -> AppResult<Self> {
        Ok(Self {
            ffmpeg_service: FFmpegService::new()?,
            cancel_flag,
        })
    }

    /// Build the FFmpeg filter_complex for combining video, intro, and audio
    pub fn build_filter_complex(
        &self,
        settings: &ExportSettings,
        video: &VideoInfo,
        intro: Option<&IntroInfo>,
        music_tracks: &[MusicInfo],
        total_audio_duration_ms: i64,
    ) -> AppResult<(String, Vec<String>)> {
        let (output_width, output_height) = settings.resolution.dimensions();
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

        // Calculate loop duration based on total audio duration
        let loop_duration_ms = match settings.loop_mode {
            LoopMode::Auto => total_audio_duration_ms,
            LoopMode::Fixed => {
                settings.loop_count.map(|c| c as i64 * video.duration_ms).unwrap_or(total_audio_duration_ms)
            }
        };

        let loop_duration_secs = loop_duration_ms as f64 / 1000.0;

        // Build video filter chain
        let video_filter = self.build_video_filter(
            0,
            video,
            output_width,
            output_height,
            &settings.aspect_ratio_handling,
            settings.fps,
        );

        filter_parts.push(format!("{};", video_filter));

        // Apply looping and duration limit to video
        filter_parts.push(format!(
            "[v0]trim=duration={},setpts=PTS-STARTPTS[vmain];",
            loop_duration_secs
        ));

        // Handle intro overlay if present
        let _final_video_label = if let Some(intro_idx) = intro_input_index {
            let intro = intro.unwrap();
            let intro_filter = self.build_intro_filter(
                intro_idx,
                intro,
                output_width,
                output_height,
                settings.fps,
            );
            filter_parts.push(format!("{};", intro_filter));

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
                    "[vmain]format=yuva420p[vmain_alpha];[vmain_alpha][vintro]overlay=enable='between(t,{},{})':eof_action=pass:format=auto[vfinal_alpha];[vfinal_alpha]format=yuv420p[vfinal];",
                    intro_delay_secs,
                    intro_end_secs
                ));
            } else {
                filter_parts.push(format!(
                    "[vmain][vintro]overlay=enable='between(t,{},{})':eof_action=pass[vfinal];",
                    intro_delay_secs,
                    intro_end_secs
                ));
            }

            "vfinal"
        } else {
            "vmain"
        };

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

        // Build final filter complex string
        let filter_complex = filter_parts.join("\n");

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
                // Crop to fit output aspect ratio, then scale
                if video_aspect > output_aspect {
                    // Video is wider - crop sides
                    let new_width = (video.height as f64 * output_aspect) as i32;
                    format!(
                        "[{}:v]crop={}:{}:(iw-{})/2:0,scale={}:{},fps={}[v0]",
                        input_index, new_width, video.height, new_width,
                        output_width, output_height, fps
                    )
                } else {
                    // Video is taller - crop top/bottom
                    let new_height = (video.width as f64 / output_aspect) as i32;
                    format!(
                        "[{}:v]crop={}:{}:0:(ih-{})/2,scale={}:{},fps={}[v0]",
                        input_index, video.width, new_height, new_height,
                        output_width, output_height, fps
                    )
                }
            }
            AspectRatioHandling::Letterbox => {
                // Scale to fit within bounds, add black bars
                format!(
                    "[{}:v]scale={}:{}:force_original_aspect_ratio=decrease,pad={}:{}:(ow-iw)/2:(oh-ih)/2:black,fps={}[v0]",
                    input_index, output_width, output_height, output_width, output_height, fps
                )
            }
            AspectRatioHandling::BlurBackground => {
                // Create blurred background and overlay sharp video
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
        // Scale intro to match output, preserving alpha if present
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

    /// Export video with progress callback
    pub async fn export_video(
        &self,
        job_id: &str,
        settings: &ExportSettings,
        video: &VideoInfo,
        intro: Option<&IntroInfo>,
        music_tracks: &[MusicInfo],
        progress_sender: mpsc::Sender<ExportProgress>,
    ) -> AppResult<()> {
        let job_id = job_id.to_string();

        // Calculate total audio duration
        let total_audio_duration_ms: i64 = music_tracks.iter().map(|m| m.duration_ms).sum();

        if total_audio_duration_ms == 0 {
            return Err(AppError::Export("No music tracks provided".to_string()));
        }

        // Send initial progress
        let _ = progress_sender.send(ExportProgress {
            job_id: job_id.clone(),
            status: ExportStatus::Running,
            percent: 0.0,
            current_step: "Building filter complex...".to_string(),
            eta: None,
            output_path: None,
            error: None,
        }).await;

        // Build filter complex
        let (filter_complex, input_args) = self.build_filter_complex(
            settings, video, intro, music_tracks, total_audio_duration_ms
        )?;

        let final_duration_secs = total_audio_duration_ms as f64 / 1000.0;

        // Build FFmpeg command
        let ffmpeg_path = which::which("ffmpeg")
            .unwrap_or_else(|_| PathBuf::from("ffmpeg"));

        let mut cmd = Command::new(&ffmpeg_path);
        cmd.args(&input_args);
        cmd.args(["-filter_complex", &filter_complex]);

        // Determine output maps based on whether we have audio
        let final_video_label = if intro.is_some() { "vfinal" } else { "vmain" };
        cmd.args(["-map", &format!("[{}]", final_video_label)]);

        if !music_tracks.is_empty() {
            cmd.args(["-map", "[afinal]"]);
        }

        // Output settings
        cmd.args([
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "18",
            "-b:v", &settings.bitrate.to_string(),
            "-c:a", "aac",
            "-b:a", &settings.resolution.recommended_audio_bitrate().to_string(),
            "-t", &final_duration_secs.to_string(),
            "-y",
            "-progress", "pipe:1",
            &settings.output_path,
        ]);

        cmd.stdout(std::process::Stdio::piped());
        cmd.stderr(std::process::Stdio::piped());

        let _ = progress_sender.send(ExportProgress {
            job_id: job_id.clone(),
            status: ExportStatus::Running,
            percent: 1.0,
            current_step: "Starting FFmpeg...".to_string(),
            eta: None,
            output_path: None,
            error: None,
        }).await;

        let mut child = cmd.spawn()
            .map_err(|e| AppError::FFmpeg(format!("Failed to spawn FFmpeg: {}", e)))?;

        let stdout = child.stdout.take()
            .ok_or_else(|| AppError::FFmpeg("Failed to capture stdout".to_string()))?;

        let mut reader = BufReader::new(stdout).lines();
        let cancel_flag = self.cancel_flag.clone();
        let total_duration_us = (total_audio_duration_ms * 1000) as f64;

        // Parse FFmpeg progress output
        let mut current_time_us: f64;

        while let Some(line) = reader.next_line().await.map_err(|e| AppError::FFmpeg(e.to_string()))? {
            // Check for cancellation
            if cancel_flag.load(Ordering::Relaxed) {
                child.kill().await.ok();
                let _ = progress_sender.send(ExportProgress {
                    job_id: job_id.clone(),
                    status: ExportStatus::Cancelled,
                    percent: 0.0,
                    current_step: "Export cancelled".to_string(),
                    eta: None,
                    output_path: None,
                    error: None,
                }).await;
                return Err(AppError::Export("Export cancelled by user".to_string()));
            }

            // Parse progress line
            if line.starts_with("out_time_us=") {
                if let Ok(time_us) = line.trim_start_matches("out_time_us=").parse::<f64>() {
                    current_time_us = time_us;
                    let percent = (current_time_us / total_duration_us * 100.0).min(99.0);

                    let remaining_us = total_duration_us - current_time_us;
                    let eta_secs = if current_time_us > 0.0 {
                        Some((remaining_us / current_time_us * (current_time_us / 1_000_000.0)) as i64)
                    } else {
                        None
                    };

                    let _ = progress_sender.send(ExportProgress {
                        job_id: job_id.clone(),
                        status: ExportStatus::Running,
                        percent,
                        current_step: format!("Encoding: {:.1}%", percent),
                        eta: eta_secs,
                        output_path: None,
                        error: None,
                    }).await;
                }
            }
        }

        // Wait for FFmpeg to finish
        let status = child.wait().await
            .map_err(|e| AppError::FFmpeg(format!("FFmpeg process error: {}", e)))?;

        if status.success() {
            let _ = progress_sender.send(ExportProgress {
                job_id: job_id.clone(),
                status: ExportStatus::Completed,
                percent: 100.0,
                current_step: "Export completed".to_string(),
                eta: Some(0),
                output_path: Some(settings.output_path.clone()),
                error: None,
            }).await;
            Ok(())
        } else {
            let error_msg = "FFmpeg encoding failed".to_string();
            let _ = progress_sender.send(ExportProgress {
                job_id: job_id.clone(),
                status: ExportStatus::Failed,
                percent: 0.0,
                current_step: "Export failed".to_string(),
                eta: None,
                output_path: None,
                error: Some(error_msg.clone()),
            }).await;
            Err(AppError::FFmpeg(error_msg))
        }
    }

    /// Cancel ongoing export
    pub fn cancel(&self) {
        self.cancel_flag.store(true, Ordering::Relaxed);
    }

    /// Reset cancel flag for new export
    pub fn reset_cancel(&self) {
        self.cancel_flag.store(false, Ordering::Relaxed);
    }

    /// Estimate output file size in bytes
    pub fn estimate_output_size(
        &self,
        settings: &ExportSettings,
        total_duration_ms: i64,
    ) -> u64 {
        let duration_secs = total_duration_ms as f64 / 1000.0;

        // Video bitrate + audio bitrate in bits per second
        let video_bitrate = settings.bitrate as f64;
        let audio_bitrate = settings.resolution.recommended_audio_bitrate() as f64;

        // Total bitrate in bits/sec, convert to bytes
        let total_bits_per_sec = video_bitrate + audio_bitrate;
        let estimated_bytes = (total_bits_per_sec * duration_secs / 8.0) as u64;

        // Add ~10% overhead for container, headers, etc.
        (estimated_bytes as f64 * 1.1) as u64
    }
}

impl Default for ExportService {
    fn default() -> Self {
        Self::new().expect("Failed to create ExportService")
    }
}
