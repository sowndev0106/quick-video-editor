use tauri::State;
use crate::error::AppResult;
use crate::models::{Project, CreateProjectInput, UpdateProjectInput};
use crate::state::AppState;
use crate::db::ProjectRepository;

#[tauri::command]
pub async fn create_project(
    state: State<'_, AppState>,
    input: CreateProjectInput,
) -> AppResult<Project> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.create_project(&input)
}

#[tauri::command]
pub async fn get_project(
    state: State<'_, AppState>,
    id: String,
) -> AppResult<Option<Project>> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.get_project_by_id(&id)
}

#[tauri::command]
pub async fn get_all_projects(state: State<'_, AppState>) -> AppResult<Vec<Project>> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.get_all_projects()
}

#[tauri::command]
pub async fn update_project(
    state: State<'_, AppState>,
    id: String,
    input: UpdateProjectInput,
) -> AppResult<Option<Project>> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.update_project(&id, &input)
}

#[tauri::command]
pub async fn delete_project(
    state: State<'_, AppState>,
    id: String,
) -> AppResult<bool> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.delete_project(&id)
}

#[tauri::command]
pub async fn save_project_playlist(
    state: State<'_, AppState>,
    project_id: String,
    music_ids: Vec<String>,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.save_playlist(&project_id, &music_ids)
}

#[tauri::command]
pub async fn get_project_playlist(
    state: State<'_, AppState>,
    project_id: String,
) -> AppResult<Vec<String>> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.get_playlist(&project_id)
}

#[tauri::command]
pub async fn add_to_project_playlist(
    state: State<'_, AppState>,
    project_id: String,
    music_id: String,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.add_to_playlist(&project_id, &music_id)
}

#[tauri::command]
pub async fn remove_from_project_playlist(
    state: State<'_, AppState>,
    project_id: String,
    music_id: String,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.remove_from_playlist(&project_id, &music_id)
}

#[tauri::command]
pub async fn reorder_project_playlist(
    state: State<'_, AppState>,
    project_id: String,
    from_index: i32,
    to_index: i32,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = ProjectRepository::new(&conn);
    repo.move_playlist_item(&project_id, from_index, to_index)
}
