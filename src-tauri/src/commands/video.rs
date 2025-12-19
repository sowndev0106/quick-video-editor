use std::path::Path;
use tauri::State;
use crate::error::AppResult;
use crate::models::{Video, Intro};
use crate::state::AppState;
use crate::services::{FileManager, FFmpegService, MediaAnalyzer};

#[tauri::command]
pub async fn import_video(
    state: State<'_, AppState>,
    file_path: String,
) -> AppResult<Video> {
    let path = Path::new(&file_path);
    let file_manager = FileManager::new()?;

    // Validate file
    file_manager.validate_path(path)?;

    if !FileManager::is_video_file(path) {
        return Err(crate::error::AppError::InvalidFormat(
            "Not a valid video file".to_string()
        ));
    }

    // Analyze video
    let analyzer = MediaAnalyzer::new()?;
    let analysis = analyzer.analyze_video(path).await?;

    // Get file info
    let file_size = FileManager::get_file_size(path)? as i64;
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("video")
        .to_string();

    // Generate ID and timestamp
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Generate thumbnail
    let thumbnails_dir = file_manager.get_thumbnails_dir()?;
    let thumbnail_path = thumbnails_dir.join(format!("{}.jpg", id));
    let ffmpeg = FFmpegService::new()?;

    // Take thumbnail at 1 second or 10% of duration
    let thumbnail_time = (analysis.duration_ms as f64 / 1000.0 * 0.1).min(1.0);
    ffmpeg.generate_thumbnail(path, &thumbnail_path, thumbnail_time).await?;

    let video = Video {
        id: id.clone(),
        name: file_name,
        file_path: file_path.clone(),
        duration_ms: analysis.duration_ms,
        width: analysis.width,
        height: analysis.height,
        fps: analysis.fps,
        file_size,
        thumbnail_path: Some(thumbnail_path.to_string_lossy().to_string()),
        created_at: now.clone(),
        updated_at: now,
    };

    // Save to database
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.insert_video(&video)?;

    Ok(video)
}

#[tauri::command]
pub async fn get_all_videos(state: State<'_, AppState>) -> AppResult<Vec<Video>> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.get_all_videos()
}

#[tauri::command]
pub async fn get_video(state: State<'_, AppState>, id: String) -> AppResult<Option<Video>> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.get_video_by_id(&id)
}

#[tauri::command]
pub async fn delete_video(state: State<'_, AppState>, id: String) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);

    // Get video to find thumbnail path
    if let Some(video) = repo.get_video_by_id(&id)? {
        // Delete thumbnail if exists
        if let Some(thumbnail_path) = video.thumbnail_path {
            let file_manager = FileManager::new()?;
            let _ = file_manager.delete_file(Path::new(&thumbnail_path));
        }
    }

    repo.delete_video(&id)
}

// Intro commands
#[tauri::command]
pub async fn import_intro(
    state: State<'_, AppState>,
    file_path: String,
) -> AppResult<Intro> {
    let path = Path::new(&file_path);
    let file_manager = FileManager::new()?;

    // Validate file
    file_manager.validate_path(path)?;

    if !FileManager::is_intro_file(path) {
        return Err(crate::error::AppError::InvalidFormat(
            "Not a valid intro file (WebM or MOV with alpha)".to_string()
        ));
    }

    // Analyze video
    let analyzer = MediaAnalyzer::new()?;
    let analysis = analyzer.analyze_video(path).await?;
    let has_alpha = analyzer.check_intro_transparency(path).await?;

    // Get file info
    let file_name = path
        .file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("intro")
        .to_string();

    // Generate ID and timestamp
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    // Generate thumbnail
    let thumbnails_dir = file_manager.get_thumbnails_dir()?;
    let thumbnail_path = thumbnails_dir.join(format!("{}_intro.png", id));
    let ffmpeg = FFmpegService::new()?;

    let thumbnail_time = (analysis.duration_ms as f64 / 1000.0 * 0.1).min(1.0);
    ffmpeg.generate_thumbnail(path, &thumbnail_path, thumbnail_time).await?;

    let intro = Intro {
        id: id.clone(),
        name: file_name,
        file_path: file_path.clone(),
        duration_ms: analysis.duration_ms,
        width: analysis.width,
        height: analysis.height,
        has_alpha,
        thumbnail_path: Some(thumbnail_path.to_string_lossy().to_string()),
        created_at: now.clone(),
        updated_at: now,
    };

    // Save to database
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.insert_intro(&intro)?;

    Ok(intro)
}

#[tauri::command]
pub async fn get_all_intros(state: State<'_, AppState>) -> AppResult<Vec<Intro>> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.get_all_intros()
}

#[tauri::command]
pub async fn get_intro(state: State<'_, AppState>, id: String) -> AppResult<Option<Intro>> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);
    repo.get_intro_by_id(&id)
}

#[tauri::command]
pub async fn delete_intro(state: State<'_, AppState>, id: String) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::VideoRepository::new(&conn);

    // Get intro to find thumbnail path
    if let Some(intro) = repo.get_intro_by_id(&id)? {
        if let Some(thumbnail_path) = intro.thumbnail_path {
            let file_manager = FileManager::new()?;
            let _ = file_manager.delete_file(Path::new(&thumbnail_path));
        }
    }

    repo.delete_intro(&id)
}

#[tauri::command]
pub async fn check_intro_transparency(file_path: String) -> AppResult<bool> {
    let path = Path::new(&file_path);
    let analyzer = MediaAnalyzer::new()?;
    analyzer.check_intro_transparency(path).await
}
