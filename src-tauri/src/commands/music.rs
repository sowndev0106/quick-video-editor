use std::path::Path;
use tauri::State;
use walkdir::WalkDir;
use crate::error::{AppError, AppResult};
use crate::models::{MusicTrack, PaginatedMusic, MusicFilters, MusicBatchImportResult, ImportError};
use crate::state::AppState;
use crate::services::{FileManager, FFmpegService, MediaAnalyzer};
use crate::db::{MusicRepository, CategoryRepository};

#[tauri::command]
pub async fn import_music(
    state: State<'_, AppState>,
    file_paths: Vec<String>,
) -> AppResult<MusicBatchImportResult> {
    let file_manager = FileManager::new()?;
    let analyzer = MediaAnalyzer::new()?;

    let mut result = MusicBatchImportResult {
        total: file_paths.len(),
        successful: 0,
        failed: 0,
        tracks: Vec::new(),
        errors: Vec::new(),
    };

    for file_path in file_paths {
        match import_single_music(&state, &file_manager, &analyzer, &file_path).await {
            Ok(track) => {
                result.successful += 1;
                result.tracks.push(track);
            }
            Err(e) => {
                result.failed += 1;
                result.errors.push(ImportError {
                    file_path,
                    error: e.to_string(),
                });
            }
        }
    }

    Ok(result)
}

async fn import_single_music(
    state: &State<'_, AppState>,
    file_manager: &FileManager,
    analyzer: &MediaAnalyzer,
    file_path: &str,
) -> AppResult<MusicTrack> {
    let path = Path::new(file_path);

    // Validate file
    file_manager.validate_path(path)?;

    if !FileManager::is_audio_file(path) {
        return Err(AppError::InvalidFormat("Not a valid audio file".to_string()));
    }

    // Analyze audio
    let analysis = analyzer.analyze_audio(path).await?;

    // Get file info
    let file_size = FileManager::get_file_size(path)? as i64;

    // Generate ID and timestamp
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let track = MusicTrack {
        id: id.clone(),
        title: analysis.title.unwrap_or_else(|| {
            path.file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("Unknown")
                .to_string()
        }),
        artist: analysis.artist,
        file_path: file_path.to_string(),
        duration_ms: analysis.duration_ms,
        file_size,
        sample_rate: Some(analysis.sample_rate),
        bitrate: Some(analysis.bitrate),
        waveform_data: None,
        categories: Vec::new(),
        created_at: now.clone(),
        updated_at: now,
    };

    // Save to database
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);
    repo.insert_music(&track)?;

    Ok(track)
}

#[tauri::command]
pub async fn import_music_folder(
    state: State<'_, AppState>,
    folder_path: String,
) -> AppResult<MusicBatchImportResult> {
    let file_manager = FileManager::new()?;
    file_manager.validate_path(Path::new(&folder_path))?;

    // Collect all audio files
    let mut audio_files = Vec::new();
    for entry in WalkDir::new(&folder_path).into_iter().filter_map(|e| e.ok()) {
        let path = entry.path();
        if path.is_file() && FileManager::is_audio_file(path) {
            if let Some(path_str) = path.to_str() {
                audio_files.push(path_str.to_string());
            }
        }
    }

    // Import all files
    import_music(state, audio_files).await
}

#[tauri::command]
pub async fn get_all_music(
    state: State<'_, AppState>,
    page: Option<i64>,
    per_page: Option<i64>,
    search: Option<String>,
    category_ids: Option<Vec<String>>,
    category_filter_mode: Option<String>,
    sort_by: Option<String>,
    sort_order: Option<String>,
    duration_min: Option<i64>,
    duration_max: Option<i64>,
) -> AppResult<PaginatedMusic> {
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);

    let filters = MusicFilters {
        search,
        category_ids,
        category_filter_mode,
        sort_by,
        sort_order,
        duration_min,
        duration_max,
    };

    repo.get_all_music(page.unwrap_or(1), per_page.unwrap_or(50), &filters)
}

#[tauri::command]
pub async fn get_music(state: State<'_, AppState>, id: String) -> AppResult<Option<MusicTrack>> {
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);
    repo.get_music_by_id(&id)
}

#[tauri::command]
pub async fn delete_music(state: State<'_, AppState>, id: String) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);
    repo.delete_music(&id)
}

#[tauri::command]
pub async fn delete_music_batch(state: State<'_, AppState>, ids: Vec<String>) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);
    repo.delete_music_batch(&ids)
}

#[tauri::command]
pub async fn get_random_music(
    state: State<'_, AppState>,
    count: u32,
    category_ids: Option<Vec<String>>,
    exclude_ids: Option<Vec<String>>,
) -> AppResult<Vec<MusicTrack>> {
    let conn = state.db.lock().unwrap();
    let repo = MusicRepository::new(&conn);
    repo.get_random_music(count, category_ids, exclude_ids)
}

#[tauri::command]
pub async fn generate_waveform(
    state: State<'_, AppState>,
    music_id: String,
) -> AppResult<Vec<f32>> {
    // Get music track
    let file_path = {
        let conn = state.db.lock().unwrap();
        let repo = MusicRepository::new(&conn);
        let track = repo.get_music_by_id(&music_id)?
            .ok_or_else(|| AppError::FileNotFound(format!("Music track not found: {}", music_id)))?;
        track.file_path
    };

    // Generate waveform
    let ffmpeg = FFmpegService::new()?;
    let waveform = ffmpeg.generate_waveform(Path::new(&file_path), 200).await?;

    // Save waveform to database
    {
        let conn = state.db.lock().unwrap();
        let repo = MusicRepository::new(&conn);
        repo.update_waveform(&music_id, &waveform)?;
    }

    Ok(waveform)
}

#[tauri::command]
pub async fn assign_music_categories(
    state: State<'_, AppState>,
    music_id: String,
    category_ids: Vec<String>,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.set_music_categories(&music_id, &category_ids)
}

#[tauri::command]
pub async fn bulk_assign_categories(
    state: State<'_, AppState>,
    music_ids: Vec<String>,
    category_ids: Vec<String>,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.assign_categories_to_music(&music_ids, &category_ids)
}
