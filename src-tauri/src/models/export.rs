use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Resolution {
    P480,
    P720,
    P1080,
    P1440,
    P4K,
}

impl Resolution {
    pub fn dimensions(&self) -> (u32, u32) {
        match self {
            Resolution::P480 => (854, 480),
            Resolution::P720 => (1280, 720),
            Resolution::P1080 => (1920, 1080),
            Resolution::P1440 => (2560, 1440),
            Resolution::P4K => (3840, 2160),
        }
    }

    pub fn recommended_video_bitrate(&self) -> u32 {
        match self {
            Resolution::P480 => 2_500_000,
            Resolution::P720 => 5_000_000,
            Resolution::P1080 => 8_000_000,
            Resolution::P1440 => 16_000_000,
            Resolution::P4K => 40_000_000,
        }
    }

    pub fn recommended_audio_bitrate(&self) -> u32 {
        match self {
            Resolution::P480 => 128_000,
            Resolution::P720 => 192_000,
            Resolution::P1080 => 256_000,
            Resolution::P1440 => 320_000,
            Resolution::P4K => 384_000,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum AspectRatioHandling {
    Crop,
    Letterbox,
    BlurBackground,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum IntroPosition {
    Start,
    Custom,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LoopMode {
    Auto,
    Fixed,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "lowercase")]
pub enum ExportStatus {
    Pending,
    Running,
    Completed,
    Failed,
    Cancelled,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportSettings {
    pub video_id: String,
    pub intro_id: Option<String>,
    pub music_ids: Vec<String>,
    pub output_path: String,
    pub resolution: Resolution,
    pub bitrate: u32,
    pub fps: u32,
    pub intro_position: IntroPosition,
    pub intro_time_ms: Option<i64>,
    pub loop_mode: LoopMode,
    pub loop_count: Option<u32>,
    pub aspect_ratio_handling: AspectRatioHandling,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportProgress {
    pub job_id: String,
    pub status: ExportStatus,
    pub percent: f64,
    pub current_step: String,
    pub eta: Option<i64>,
    pub output_path: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportJob {
    pub id: String,
    pub status: ExportStatus,
    pub progress: f64,
    pub settings: ExportSettings,
    pub started_at: Option<String>,
    pub completed_at: Option<String>,
    pub error: Option<String>,
}
