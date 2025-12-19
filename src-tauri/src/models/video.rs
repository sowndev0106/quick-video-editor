use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Video {
    pub id: String,
    pub name: String,
    pub file_path: String,
    pub duration_ms: i64,
    pub width: i32,
    pub height: i32,
    pub fps: f64,
    pub file_size: i64,
    pub thumbnail_path: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Intro {
    pub id: String,
    pub name: String,
    pub file_path: String,
    pub duration_ms: i64,
    pub width: i32,
    pub height: i32,
    pub has_alpha: bool,
    pub thumbnail_path: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct VideoImportResult {
    pub success: bool,
    pub video: Option<Video>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IntroImportResult {
    pub success: bool,
    pub intro: Option<Intro>,
    pub error: Option<String>,
    pub has_transparency_warning: Option<bool>,
}
