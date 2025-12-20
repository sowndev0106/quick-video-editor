use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use tauri::{AppHandle, Emitter, State};
use tokio::sync::{mpsc, RwLock};
use crate::error::AppResult;
use crate::services::preview::{
    PreviewProgress, PreviewResult, PreviewService, PreviewSettings, TimelineInfo,
};
use crate::services::{IntroInfo, MusicInfo, VideoInfo};
use crate::state::AppState;
use crate::db::{VideoRepository, MusicRepository};

/// Store for active preview jobs
pub struct PreviewState {
    pub jobs: RwLock<HashMap<String, Arc<AtomicBool>>>,
}

impl PreviewState {
    pub fn new() -> Self {
        Self {
            jobs: RwLock::new(HashMap::new()),
        }
    }
}

impl Default for PreviewState {
    fn default() -> Self {
        Self::new()
    }
}

/// Generate a preview video with the given settings
#[tauri::command]
pub async fn generate_preview(
    app: AppHandle,
    state: State<'_, AppState>,
    preview_state: State<'_, PreviewState>,
    settings: PreviewSettings,
) -> AppResult<PreviewResult> {
    let preview_id = uuid::Uuid::new_v4().to_string();
    let cancel_flag = Arc::new(AtomicBool::new(false));

    // Store the cancel flag for this preview
    {
        let mut jobs = preview_state.jobs.write().await;
        // Clear old preview jobs (only keep this one)
        jobs.clear();
        jobs.insert(preview_id.clone(), cancel_flag.clone());
    }

    // Get video info from database
    let (video, intro, music_tracks, music_track_names) = {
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
        let mut music_track_names: Vec<(String, String)> = Vec::new(); // (id, name)

        for music_id in &settings.music_ids {
            let music_record = music_repo.get_music_by_id(music_id)?
                .ok_or_else(|| crate::error::AppError::NotFound(format!("Music not found: {}", music_id)))?;

            music_tracks.push(MusicInfo {
                path: music_record.file_path.clone(),
                duration_ms: music_record.duration_ms,
            });
            music_track_names.push((music_id.clone(), music_record.title));
        }

        (video, intro, music_tracks, music_track_names)
    };

    // Create progress channel
    let (tx, mut rx) = mpsc::channel::<PreviewProgress>(100);

    // Spawn progress forwarder
    let app_for_progress = app.clone();
    tauri::async_runtime::spawn(async move {
        while let Some(progress) = rx.recv().await {
            let _ = app_for_progress.emit("preview-progress", &progress);
        }
    });

    // Create preview service with cancel flag
    let preview_service = PreviewService::with_cancel_flag(cancel_flag);

    // Generate preview
    let intro_ref = intro.as_ref();
    let result = preview_service.generate_preview(
        &settings,
        &video,
        intro_ref,
        &music_tracks,
        tx,
    ).await?;

    // Create proper timeline with track names
    let max_duration_ms = settings.max_duration_ms.unwrap_or(300_000);
    let music_info_with_names: Vec<(String, String, MusicInfo)> = music_track_names
        .into_iter()
        .zip(music_tracks.into_iter())
        .map(|((id, name), info)| (id, name, info))
        .collect();

    let timeline = PreviewService::calculate_timeline(
        &settings,
        &video,
        intro_ref,
        &music_info_with_names,
        max_duration_ms,
    );

    Ok(PreviewResult {
        preview_id: result.preview_id,
        preview_path: result.preview_path,
        duration_ms: result.duration_ms,
        timeline,
    })
}

/// Cancel an ongoing preview generation
#[tauri::command]
pub async fn cancel_preview(
    preview_state: State<'_, PreviewState>,
) -> AppResult<()> {
    let jobs = preview_state.jobs.read().await;
    for cancel_flag in jobs.values() {
        cancel_flag.store(true, Ordering::Relaxed);
    }
    Ok(())
}

/// Get timeline information without generating a preview
#[tauri::command]
pub async fn get_preview_timeline(
    state: State<'_, AppState>,
    settings: PreviewSettings,
) -> AppResult<TimelineInfo> {
    let conn = state.db.lock().unwrap();
    let video_repo = VideoRepository::new(&conn);
    let music_repo = MusicRepository::new(&conn);

    // Get video info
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

    // Get music tracks info with names
    let mut music_info_with_names: Vec<(String, String, MusicInfo)> = Vec::new();

    for music_id in &settings.music_ids {
        let music_record = music_repo.get_music_by_id(music_id)?
            .ok_or_else(|| crate::error::AppError::NotFound(format!("Music not found: {}", music_id)))?;

        music_info_with_names.push((
            music_id.clone(),
            music_record.title,
            MusicInfo {
                path: music_record.file_path,
                duration_ms: music_record.duration_ms,
            },
        ));
    }

    drop(conn);

    let max_duration_ms = settings.max_duration_ms.unwrap_or(300_000);
    let intro_ref = intro.as_ref();

    let timeline = PreviewService::calculate_timeline(
        &settings,
        &video,
        intro_ref,
        &music_info_with_names,
        max_duration_ms,
    );

    Ok(timeline)
}

/// Clean up all cached previews
#[tauri::command]
pub async fn cleanup_previews() -> AppResult<u64> {
    let cleaned_bytes = PreviewService::cleanup_all_previews()?;
    Ok(cleaned_bytes)
}

/// Check if a cached preview exists for the given settings
#[tauri::command]
pub async fn has_cached_preview(settings: PreviewSettings) -> AppResult<bool> {
    PreviewService::has_cached_preview(&settings)
}
