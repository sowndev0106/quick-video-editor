use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};
use tokio::sync::{mpsc, RwLock};
use crate::error::AppResult;
use crate::models::export::{ExportProgress, ExportSettings, ExportStatus};
use crate::services::{ExportService, IntroInfo, MusicInfo, VideoInfo};
use crate::state::AppState;
use crate::db::{VideoRepository, MusicRepository};

// Store for active export jobs
pub struct ExportState {
    pub jobs: RwLock<HashMap<String, Arc<AtomicBool>>>,
}

impl ExportState {
    pub fn new() -> Self {
        Self {
            jobs: RwLock::new(HashMap::new()),
        }
    }
}

impl Default for ExportState {
    fn default() -> Self {
        Self::new()
    }
}

#[tauri::command]
pub async fn start_export(
    app: AppHandle,
    state: State<'_, AppState>,
    export_state: State<'_, ExportState>,
    settings: ExportSettings,
) -> AppResult<String> {
    let job_id = uuid::Uuid::new_v4().to_string();
    let cancel_flag = Arc::new(AtomicBool::new(false));

    // Store the cancel flag for this job
    {
        let mut jobs = export_state.jobs.write().await;
        jobs.insert(job_id.clone(), cancel_flag.clone());
    }

    // Get video info from database
    let conn = state.db.lock().unwrap();
    let video_repo = VideoRepository::new(&conn);

    let video_record = video_repo.get_video_by_id(&settings.video_id)?
        .ok_or_else(|| crate::error::AppError::NotFound(format!("Video not found: {}", settings.video_id)))?;

    let video = VideoInfo {
        path: video_record.file_path,
        duration_ms: video_record.duration_ms,
        width: video_record.width,
        height: video_record.height,
    };

    // Get intro info if provided
    let intro = if let Some(intro_id) = &settings.intro_id {
        let intro_record = video_repo.get_intro_by_id(intro_id)?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("Intro not found: {}", intro_id)))?;

        Some(IntroInfo {
            path: intro_record.file_path,
            duration_ms: intro_record.duration_ms,
            has_alpha: intro_record.has_alpha,
        })
    } else {
        None
    };

    // Get music tracks info
    let music_repo = MusicRepository::new(&conn);
    let mut music_tracks: Vec<MusicInfo> = Vec::new();

    for music_id in &settings.music_ids {
        let music_record = music_repo.get_music_by_id(music_id)?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("Music not found: {}", music_id)))?;

        music_tracks.push(MusicInfo {
            path: music_record.file_path,
            duration_ms: music_record.duration_ms,
        });
    }

    drop(conn); // Release lock before async operations

    // Clone values for the async task
    let job_id_clone = job_id.clone();
    let app_clone = app.clone();

    // Spawn export task
    tauri::async_runtime::spawn(async move {
        let export_service = match ExportService::with_cancel_flag(cancel_flag) {
            Ok(service) => service,
            Err(e) => {
                let _ = app_clone.emit("export-progress", ExportProgress {
                    job_id: job_id_clone,
                    status: ExportStatus::Failed,
                    percent: 0.0,
                    current_step: "Failed to initialize export service".to_string(),
                    eta: None,
                    output_path: None,
                    error: Some(e.to_string()),
                });
                return;
            }
        };

        let (tx, mut rx) = mpsc::channel::<ExportProgress>(100);

        // Spawn progress forwarder
        let app_for_progress = app_clone.clone();
        tauri::async_runtime::spawn(async move {
            while let Some(progress) = rx.recv().await {
                let _ = app_for_progress.emit("export-progress", &progress);
            }
        });

        // Run export
        let intro_ref = intro.as_ref();
        let result = export_service.export_video(&job_id_clone, &settings, &video, intro_ref, &music_tracks, tx).await;

        if let Err(e) = result {
            tracing::error!("Export failed: {}", e);
        }
    });

    Ok(job_id)
}

#[tauri::command]
pub async fn cancel_export(
    export_state: State<'_, ExportState>,
    job_id: String,
) -> AppResult<()> {
    let jobs = export_state.jobs.read().await;
    if let Some(cancel_flag) = jobs.get(&job_id) {
        cancel_flag.store(true, Ordering::Relaxed);
        Ok(())
    } else {
        Err(crate::error::AppError::NotFound(format!("Export job not found: {}", job_id)))
    }
}

#[tauri::command]
pub async fn estimate_export_size(
    state: State<'_, AppState>,
    settings: ExportSettings,
) -> AppResult<u64> {
    // Get music tracks to calculate total duration
    let conn = state.db.lock().unwrap();
    let music_repo = MusicRepository::new(&conn);

    let mut total_duration_ms: i64 = 0;
    for music_id in &settings.music_ids {
        if let Some(music) = music_repo.get_music_by_id(music_id)? {
            total_duration_ms += music.duration_ms;
        }
    }

    drop(conn);

    let export_service = ExportService::new()?;
    let estimated_size = export_service.estimate_output_size(&settings, total_duration_ms);

    Ok(estimated_size)
}

#[tauri::command]
pub async fn cleanup_export_job(
    export_state: State<'_, ExportState>,
    job_id: String,
) -> AppResult<()> {
    let mut jobs = export_state.jobs.write().await;
    jobs.remove(&job_id);
    Ok(())
}

/// Batch export progress tracking
#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchExportProgress {
    pub batch_id: String,
    pub total_exports: usize,
    pub current_export: usize,
    pub current_job_id: String,
    pub overall_percent: f64,
    pub current_export_percent: f64,
    pub current_step: String,
    pub completed_exports: Vec<String>,
    pub failed_exports: Vec<BatchExportError>,
    pub is_complete: bool,
}

#[derive(Debug, Clone, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchExportError {
    pub job_id: String,
    pub settings_index: usize,
    pub error: String,
}

#[derive(Debug, Clone, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BatchExportInput {
    pub settings_list: Vec<ExportSettings>,
}

#[tauri::command]
pub async fn batch_export(
    app: AppHandle,
    state: State<'_, AppState>,
    export_state: State<'_, ExportState>,
    input: BatchExportInput,
) -> AppResult<String> {
    let batch_id = uuid::Uuid::new_v4().to_string();
    let batch_cancel_flag = Arc::new(AtomicBool::new(false));

    // Store the batch cancel flag
    {
        let mut jobs = export_state.jobs.write().await;
        jobs.insert(batch_id.clone(), batch_cancel_flag.clone());
    }

    // Pre-fetch all required data while we have access to state
    let total_exports = input.settings_list.len();
    let mut export_data: Vec<(ExportSettings, VideoInfo, Option<IntroInfo>, Vec<MusicInfo>)> = Vec::new();

    {
        let conn = state.db.lock().unwrap();
        let video_repo = VideoRepository::new(&conn);
        let music_repo = MusicRepository::new(&conn);

        for settings in &input.settings_list {
            let video_record = video_repo.get_video_by_id(&settings.video_id)?
                .ok_or_else(|| crate::error::AppError::NotFound(format!("Video not found: {}", settings.video_id)))?;

            let video = VideoInfo {
                path: video_record.file_path,
                duration_ms: video_record.duration_ms,
                width: video_record.width,
                height: video_record.height,
            };

            let intro = if let Some(intro_id) = &settings.intro_id {
                let intro_record = video_repo.get_intro_by_id(intro_id)?
                    .ok_or_else(|| crate::error::AppError::NotFound(format!("Intro not found: {}", intro_id)))?;
                Some(IntroInfo {
                    path: intro_record.file_path,
                    duration_ms: intro_record.duration_ms,
                    has_alpha: intro_record.has_alpha,
                })
            } else {
                None
            };

            let mut music_tracks: Vec<MusicInfo> = Vec::new();
            for music_id in &settings.music_ids {
                let music_record = music_repo.get_music_by_id(music_id)?
                    .ok_or_else(|| crate::error::AppError::NotFound(format!("Music not found: {}", music_id)))?;
                music_tracks.push(MusicInfo {
                    path: music_record.file_path,
                    duration_ms: music_record.duration_ms,
                });
            }

            export_data.push((settings.clone(), video, intro, music_tracks));
        }
    }

    let batch_id_clone = batch_id.clone();
    let app_clone = app.clone();

    // Spawn batch export task
    tauri::async_runtime::spawn(async move {
        let mut completed_exports: Vec<String> = Vec::new();
        let mut failed_exports: Vec<BatchExportError> = Vec::new();

        for (index, (settings, video, intro, music_tracks)) in export_data.into_iter().enumerate() {
            // Check if batch was cancelled
            if batch_cancel_flag.load(Ordering::Relaxed) {
                let _ = app_clone.emit("batch-export-progress", BatchExportProgress {
                    batch_id: batch_id_clone.clone(),
                    total_exports,
                    current_export: index + 1,
                    current_job_id: String::new(),
                    overall_percent: (index as f64 / total_exports as f64) * 100.0,
                    current_export_percent: 0.0,
                    current_step: "Cancelled".to_string(),
                    completed_exports: completed_exports.clone(),
                    failed_exports: failed_exports.clone(),
                    is_complete: true,
                });
                return;
            }

            let job_id = uuid::Uuid::new_v4().to_string();
            let cancel_flag = Arc::new(AtomicBool::new(false));

            // Emit starting progress
            let _ = app_clone.emit("batch-export-progress", BatchExportProgress {
                batch_id: batch_id_clone.clone(),
                total_exports,
                current_export: index + 1,
                current_job_id: job_id.clone(),
                overall_percent: (index as f64 / total_exports as f64) * 100.0,
                current_export_percent: 0.0,
                current_step: format!("Starting export {}/{}", index + 1, total_exports),
                completed_exports: completed_exports.clone(),
                failed_exports: failed_exports.clone(),
                is_complete: false,
            });

            // Run export
            let result: Result<(), String> = async {
                let export_service = ExportService::with_cancel_flag(cancel_flag.clone())
                    .map_err(|e| e.to_string())?;

                let (tx, mut rx) = mpsc::channel::<ExportProgress>(100);

                // Spawn progress forwarder for batch
                let app_for_progress = app_clone.clone();
                let batch_id_for_progress = batch_id_clone.clone();
                let completed_for_progress = completed_exports.clone();
                let failed_for_progress = failed_exports.clone();
                let current_export_num = index + 1;

                tauri::async_runtime::spawn(async move {
                    while let Some(progress) = rx.recv().await {
                        let overall = ((current_export_num - 1) as f64 / total_exports as f64) * 100.0
                            + (progress.percent / total_exports as f64);

                        let _ = app_for_progress.emit("batch-export-progress", BatchExportProgress {
                            batch_id: batch_id_for_progress.clone(),
                            total_exports,
                            current_export: current_export_num,
                            current_job_id: progress.job_id.clone(),
                            overall_percent: overall,
                            current_export_percent: progress.percent,
                            current_step: progress.current_step,
                            completed_exports: completed_for_progress.clone(),
                            failed_exports: failed_for_progress.clone(),
                            is_complete: false,
                        });
                    }
                });

                // Run export
                let intro_ref = intro.as_ref();
                export_service.export_video(&job_id, &settings, &video, intro_ref, &music_tracks, tx).await
                    .map_err(|e| e.to_string())
            }.await;

            match result {
                Ok(_) => {
                    completed_exports.push(job_id);
                }
                Err(e) => {
                    failed_exports.push(BatchExportError {
                        job_id,
                        settings_index: index,
                        error: e,
                    });
                }
            }
        }

        // Emit completion
        let _ = app_clone.emit("batch-export-progress", BatchExportProgress {
            batch_id: batch_id_clone,
            total_exports,
            current_export: total_exports,
            current_job_id: String::new(),
            overall_percent: 100.0,
            current_export_percent: 100.0,
            current_step: "Batch export complete".to_string(),
            completed_exports,
            failed_exports,
            is_complete: true,
        });
    });

    Ok(batch_id)
}
