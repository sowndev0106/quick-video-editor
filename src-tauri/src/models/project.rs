use serde::{Deserialize, Serialize};
use crate::models::export::ExportSettings;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Project {
    pub id: String,
    pub name: String,
    pub video_id: Option<String>,
    pub intro_id: Option<String>,
    pub playlist: Vec<String>, // Music track IDs in order
    pub export_settings: Option<ExportSettings>,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CreateProjectInput {
    pub name: String,
    pub video_id: Option<String>,
    pub intro_id: Option<String>,
    pub playlist: Vec<String>,
    pub export_settings: Option<ExportSettings>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProjectInput {
    pub name: Option<String>,
    pub video_id: Option<String>,
    pub intro_id: Option<String>,
    pub playlist: Option<Vec<String>>,
    pub export_settings: Option<ExportSettings>,
}
