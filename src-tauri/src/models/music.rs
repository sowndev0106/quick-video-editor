use serde::{Deserialize, Serialize};
use super::Category;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicTrack {
    pub id: String,
    pub title: String,
    pub artist: Option<String>,
    pub file_path: String,
    pub duration_ms: i64,
    pub file_size: i64,
    pub sample_rate: Option<i32>,
    pub bitrate: Option<i32>,
    pub waveform_data: Option<Vec<f32>>,
    pub categories: Vec<Category>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicImportResult {
    pub success: bool,
    pub track: Option<MusicTrack>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicBatchImportResult {
    pub total: usize,
    pub successful: usize,
    pub failed: usize,
    pub tracks: Vec<MusicTrack>,
    pub errors: Vec<ImportError>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportError {
    pub file_path: String,
    pub error: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MusicFilters {
    pub search: Option<String>,
    pub category_ids: Option<Vec<String>>,
    pub category_filter_mode: Option<String>, // "AND" | "OR"
    pub sort_by: Option<String>,
    pub sort_order: Option<String>,
    pub duration_min: Option<i64>,
    pub duration_max: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PaginatedMusic {
    pub data: Vec<MusicTrack>,
    pub total: i64,
    pub page: i64,
    pub per_page: i64,
    pub total_pages: i64,
}
