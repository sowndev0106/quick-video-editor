pub mod commands;
pub mod db;
pub mod error;
pub mod models;
pub mod services;
pub mod state;

use commands::{ExportState, PreviewState};
use db::{get_database_path, init_database};
use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // Initialize logging
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::from_default_env()
                .add_directive(tracing::Level::INFO.into()),
        )
        .init();

    tracing::info!("Starting Quick Video Editor");

    // Initialize database
    let db_path = get_database_path().expect("Failed to get database path");
    tracing::info!("Database path: {:?}", db_path);

    let conn = init_database(&db_path).expect("Failed to initialize database");
    let app_state = AppState::new(conn);
    let export_state = ExportState::new();
    let preview_state = PreviewState::new();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(app_state)
        .manage(export_state)
        .manage(preview_state)
        .invoke_handler(tauri::generate_handler![
            // Video commands
            commands::import_video,
            commands::get_all_videos,
            commands::get_video,
            commands::delete_video,
            // Intro commands
            commands::import_intro,
            commands::get_all_intros,
            commands::get_intro,
            commands::delete_intro,
            commands::check_intro_transparency,
            // Music commands
            commands::import_music,
            commands::import_music_folder,
            commands::get_all_music,
            commands::get_music,
            commands::delete_music,
            commands::delete_music_batch,
            commands::get_random_music,
            commands::generate_waveform,
            commands::assign_music_categories,
            commands::bulk_assign_categories,
            // Category commands
            commands::create_category,
            commands::update_category,
            commands::delete_category,
            commands::get_all_categories,
            commands::get_category,
            commands::get_music_categories,
            // Export commands
            commands::start_export,
            commands::cancel_export,
            commands::estimate_export_size,
            commands::cleanup_export_job,
            commands::batch_export,
            // Preview commands
            commands::generate_preview,
            commands::cancel_preview,
            commands::get_preview_timeline,
            commands::cleanup_previews,
            commands::has_cached_preview,
            // Project commands
            commands::create_project,
            commands::get_project,
            commands::get_all_projects,
            commands::update_project,
            commands::delete_project,
            commands::save_project_playlist,
            commands::get_project_playlist,
            commands::add_to_project_playlist,
            commands::remove_from_project_playlist,
            commands::reorder_project_playlist,
            // System commands
            commands::check_disk_space,
            commands::check_export_space,
            commands::get_system_info,
            commands::open_in_explorer,
            commands::reveal_in_explorer,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
