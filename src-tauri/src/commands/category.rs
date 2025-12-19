use tauri::State;
use crate::error::AppResult;
use crate::models::{Category, CategoryWithCount};
use crate::state::AppState;
use crate::db::CategoryRepository;

#[tauri::command]
pub async fn create_category(
    state: State<'_, AppState>,
    name: String,
    color: String,
) -> AppResult<Category> {
    let id = uuid::Uuid::new_v4().to_string();
    let now = chrono::Utc::now().to_rfc3339();

    let category = Category {
        id: id.clone(),
        name,
        color,
        sort_order: 0,
        created_at: now,
    };

    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.insert_category(&category)?;

    Ok(category)
}

#[tauri::command]
pub async fn update_category(
    state: State<'_, AppState>,
    id: String,
    name: Option<String>,
    color: Option<String>,
    sort_order: Option<i32>,
) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.update_category(&id, name.as_deref(), color.as_deref(), sort_order)
}

#[tauri::command]
pub async fn delete_category(state: State<'_, AppState>, id: String) -> AppResult<()> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.delete_category(&id)
}

#[tauri::command]
pub async fn get_all_categories(state: State<'_, AppState>) -> AppResult<Vec<CategoryWithCount>> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.get_all_categories_with_count()
}

#[tauri::command]
pub async fn get_category(state: State<'_, AppState>, id: String) -> AppResult<Option<Category>> {
    let conn = state.db.lock().unwrap();
    let repo = CategoryRepository::new(&conn);
    repo.get_category_by_id(&id)
}

#[tauri::command]
pub async fn get_music_categories(
    state: State<'_, AppState>,
    music_id: String,
) -> AppResult<Vec<Category>> {
    let conn = state.db.lock().unwrap();
    let repo = crate::db::MusicRepository::new(&conn);
    repo.get_music_categories(&music_id)
}
