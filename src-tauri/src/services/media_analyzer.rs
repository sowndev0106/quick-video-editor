use std::path::Path;
use crate::error::{AppError, AppResult};
use super::FFmpegService;

pub struct MediaAnalyzer {
    ffmpeg: FFmpegService,
}

#[derive(Debug, Clone)]
pub struct VideoAnalysis {
    pub duration_ms: i64,
    pub width: i32,
    pub height: i32,
    pub fps: f64,
    pub has_audio: bool,
    pub video_codec: String,
    pub aspect_ratio: f64,
    pub is_landscape: bool,
}

#[derive(Debug, Clone)]
pub struct AudioAnalysis {
    pub duration_ms: i64,
    pub sample_rate: i32,
    pub bitrate: i32,
    pub codec: String,
    pub title: Option<String>,
    pub artist: Option<String>,
}

impl MediaAnalyzer {
    pub fn new() -> AppResult<Self> {
        Ok(Self {
            ffmpeg: FFmpegService::new()?,
        })
    }

    pub async fn analyze_video(&self, path: &Path) -> AppResult<VideoAnalysis> {
        let info = self.ffmpeg.probe(path).await?;

        let width = info.width.ok_or_else(|| {
            AppError::MediaAnalysis("Could not determine video width".to_string())
        })?;

        let height = info.height.ok_or_else(|| {
            AppError::MediaAnalysis("Could not determine video height".to_string())
        })?;

        let fps = info.fps.unwrap_or(30.0);
        let aspect_ratio = width as f64 / height as f64;
        let is_landscape = width > height;

        Ok(VideoAnalysis {
            duration_ms: info.duration_ms,
            width,
            height,
            fps,
            has_audio: info.has_audio,
            video_codec: info.video_codec.unwrap_or_else(|| "unknown".to_string()),
            aspect_ratio,
            is_landscape,
        })
    }

    pub async fn analyze_audio(&self, path: &Path) -> AppResult<AudioAnalysis> {
        let info = self.ffmpeg.probe(path).await?;

        // Try to extract ID3 tags using symphonia (may fail for some formats like WAV)
        let (title, artist) = match self.extract_audio_metadata(path) {
            Ok(metadata) => metadata,
            Err(e) => {
                tracing::debug!("Could not extract audio metadata from {:?}: {}", path, e);
                // Fallback: use filename as title
                let fallback_title = path
                    .file_stem()
                    .and_then(|s| s.to_str())
                    .map(|s| s.to_string());
                (fallback_title, None)
            }
        };

        Ok(AudioAnalysis {
            duration_ms: info.duration_ms,
            sample_rate: info.sample_rate.unwrap_or(44100),
            bitrate: info.bitrate.unwrap_or(0),
            codec: info.audio_codec.unwrap_or_else(|| "unknown".to_string()),
            title,
            artist,
        })
    }

    pub async fn check_intro_transparency(&self, path: &Path) -> AppResult<bool> {
        self.ffmpeg.check_alpha_channel(path).await
    }

    fn extract_audio_metadata(&self, path: &Path) -> AppResult<(Option<String>, Option<String>)> {
        use symphonia::core::io::MediaSourceStream;
        use symphonia::core::probe::Hint;

        let file = std::fs::File::open(path)?;
        let mss = MediaSourceStream::new(Box::new(file), Default::default());

        let mut hint = Hint::new();
        if let Some(ext) = path.extension().and_then(|e| e.to_str()) {
            hint.with_extension(ext);
        }

        let mut probed = symphonia::default::get_probe()
            .format(&hint, mss, &Default::default(), &Default::default())
            .map_err(|e| AppError::MediaAnalysis(format!("Failed to probe audio: {}", e)))?;

        let mut title = None;
        let mut artist = None;

        if let Some(metadata) = probed.format.metadata().current() {
            for tag in metadata.tags() {
                match tag.std_key {
                    Some(symphonia::core::meta::StandardTagKey::TrackTitle) => {
                        title = Some(tag.value.to_string());
                    }
                    Some(symphonia::core::meta::StandardTagKey::Artist) => {
                        artist = Some(tag.value.to_string());
                    }
                    _ => {}
                }
            }
        }

        // If no title found, use filename
        if title.is_none() {
            title = path
                .file_stem()
                .and_then(|s| s.to_str())
                .map(|s| s.to_string());
        }

        Ok((title, artist))
    }

    pub fn calculate_aspect_ratio(width: i32, height: i32) -> (i32, i32) {
        fn gcd(a: i32, b: i32) -> i32 {
            if b == 0 { a } else { gcd(b, a % b) }
        }

        let divisor = gcd(width, height);
        (width / divisor, height / divisor)
    }

    pub fn is_16_9(width: i32, height: i32) -> bool {
        let ratio = width as f64 / height as f64;
        (ratio - 16.0 / 9.0).abs() < 0.01
    }
}

impl Default for MediaAnalyzer {
    fn default() -> Self {
        Self::new().expect("Failed to create MediaAnalyzer")
    }
}
