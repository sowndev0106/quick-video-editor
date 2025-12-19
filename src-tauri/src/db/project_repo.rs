use rusqlite::{params, Connection};
use crate::error::AppResult;
use crate::models::{Project, CreateProjectInput, UpdateProjectInput, ExportSettings};

pub struct ProjectRepository<'a> {
    conn: &'a Connection,
}

impl<'a> ProjectRepository<'a> {
    pub fn new(conn: &'a Connection) -> Self {
        Self { conn }
    }

    pub fn insert_project(&self, project: &Project) -> AppResult<()> {
        let settings_json = project.export_settings.as_ref()
            .map(|s| serde_json::to_string(s).unwrap_or_default());

        self.conn.execute(
            "INSERT INTO projects (id, name, video_id, intro_id, settings_json, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
            params![
                project.id,
                project.name,
                project.video_id,
                project.intro_id,
                settings_json,
                project.created_at,
                project.updated_at,
            ],
        )?;

        // Insert playlist items
        self.save_playlist(&project.id, &project.playlist)?;

        Ok(())
    }

    pub fn create_project(&self, input: &CreateProjectInput) -> AppResult<Project> {
        let id = uuid::Uuid::new_v4().to_string();
        let now = chrono::Utc::now().to_rfc3339();

        let project = Project {
            id: id.clone(),
            name: input.name.clone(),
            video_id: input.video_id.clone(),
            intro_id: input.intro_id.clone(),
            playlist: input.playlist.clone(),
            export_settings: input.export_settings.clone(),
            created_at: now.clone(),
            updated_at: now,
        };

        self.insert_project(&project)?;
        Ok(project)
    }

    pub fn get_project_by_id(&self, id: &str) -> AppResult<Option<Project>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, video_id, intro_id, settings_json, created_at, updated_at
             FROM projects WHERE id = ?1"
        )?;

        let project = stmt.query_row(params![id], |row| {
            let settings_json: Option<String> = row.get(4)?;
            let export_settings = settings_json
                .and_then(|s| serde_json::from_str::<ExportSettings>(&s).ok());

            Ok(Project {
                id: row.get(0)?,
                name: row.get(1)?,
                video_id: row.get(2)?,
                intro_id: row.get(3)?,
                playlist: Vec::new(), // Will be filled later
                export_settings,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        });

        match project {
            Ok(mut p) => {
                p.playlist = self.get_playlist(&p.id)?;
                Ok(Some(p))
            }
            Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
            Err(e) => Err(e.into()),
        }
    }

    pub fn get_all_projects(&self) -> AppResult<Vec<Project>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, video_id, intro_id, settings_json, created_at, updated_at
             FROM projects ORDER BY updated_at DESC"
        )?;

        let projects_iter = stmt.query_map([], |row| {
            let settings_json: Option<String> = row.get(4)?;
            let export_settings = settings_json
                .and_then(|s| serde_json::from_str::<ExportSettings>(&s).ok());

            Ok(Project {
                id: row.get(0)?,
                name: row.get(1)?,
                video_id: row.get(2)?,
                intro_id: row.get(3)?,
                playlist: Vec::new(),
                export_settings,
                created_at: row.get(5)?,
                updated_at: row.get(6)?,
            })
        })?;

        let mut projects = Vec::new();
        for project in projects_iter {
            let mut p = project?;
            p.playlist = self.get_playlist(&p.id)?;
            projects.push(p);
        }

        Ok(projects)
    }

    pub fn update_project(&self, id: &str, input: &UpdateProjectInput) -> AppResult<Option<Project>> {
        // First check if project exists
        if self.get_project_by_id(id)?.is_none() {
            return Ok(None);
        }

        let now = chrono::Utc::now().to_rfc3339();
        let mut updates = vec!["updated_at = ?1".to_string()];
        let mut params_vec: Vec<Box<dyn rusqlite::ToSql>> = vec![Box::new(now)];
        let mut param_idx = 2;

        if let Some(name) = &input.name {
            updates.push(format!("name = ?{}", param_idx));
            params_vec.push(Box::new(name.clone()));
            param_idx += 1;
        }

        if let Some(video_id) = &input.video_id {
            updates.push(format!("video_id = ?{}", param_idx));
            params_vec.push(Box::new(video_id.clone()));
            param_idx += 1;
        }

        if let Some(intro_id) = &input.intro_id {
            updates.push(format!("intro_id = ?{}", param_idx));
            params_vec.push(Box::new(intro_id.clone()));
            param_idx += 1;
        }

        if let Some(settings) = &input.export_settings {
            let settings_json = serde_json::to_string(settings).unwrap_or_default();
            updates.push(format!("settings_json = ?{}", param_idx));
            params_vec.push(Box::new(settings_json));
            param_idx += 1;
        }

        // Add the id for WHERE clause
        params_vec.push(Box::new(id.to_string()));

        let sql = format!(
            "UPDATE projects SET {} WHERE id = ?{}",
            updates.join(", "),
            param_idx
        );

        let params_refs: Vec<&dyn rusqlite::ToSql> = params_vec.iter().map(|p| p.as_ref()).collect();
        self.conn.execute(&sql, params_refs.as_slice())?;

        // Update playlist if provided
        if let Some(playlist) = &input.playlist {
            self.save_playlist(id, playlist)?;
        }

        self.get_project_by_id(id)
    }

    pub fn delete_project(&self, id: &str) -> AppResult<bool> {
        // Playlist items are deleted by CASCADE
        let rows = self.conn.execute("DELETE FROM projects WHERE id = ?1", params![id])?;
        Ok(rows > 0)
    }

    pub fn save_playlist(&self, project_id: &str, music_ids: &[String]) -> AppResult<()> {
        // Delete existing playlist
        self.conn.execute(
            "DELETE FROM project_playlists WHERE project_id = ?1",
            params![project_id],
        )?;

        // Insert new playlist items
        let mut stmt = self.conn.prepare(
            "INSERT INTO project_playlists (id, project_id, music_id, sort_order) VALUES (?1, ?2, ?3, ?4)"
        )?;

        for (idx, music_id) in music_ids.iter().enumerate() {
            let id = uuid::Uuid::new_v4().to_string();
            stmt.execute(params![id, project_id, music_id, idx as i32])?;
        }

        // Update project's updated_at
        self.conn.execute(
            "UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?1",
            params![project_id],
        )?;

        Ok(())
    }

    pub fn get_playlist(&self, project_id: &str) -> AppResult<Vec<String>> {
        let mut stmt = self.conn.prepare(
            "SELECT music_id FROM project_playlists WHERE project_id = ?1 ORDER BY sort_order"
        )?;

        let music_ids = stmt.query_map(params![project_id], |row| row.get(0))?;

        let mut result = Vec::new();
        for id in music_ids {
            result.push(id?);
        }

        Ok(result)
    }

    pub fn add_to_playlist(&self, project_id: &str, music_id: &str) -> AppResult<()> {
        // Get current max sort order
        let max_order: i32 = self.conn.query_row(
            "SELECT COALESCE(MAX(sort_order), -1) FROM project_playlists WHERE project_id = ?1",
            params![project_id],
            |row| row.get(0),
        )?;

        let id = uuid::Uuid::new_v4().to_string();
        self.conn.execute(
            "INSERT INTO project_playlists (id, project_id, music_id, sort_order) VALUES (?1, ?2, ?3, ?4)",
            params![id, project_id, music_id, max_order + 1],
        )?;

        self.conn.execute(
            "UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?1",
            params![project_id],
        )?;

        Ok(())
    }

    pub fn remove_from_playlist(&self, project_id: &str, music_id: &str) -> AppResult<()> {
        self.conn.execute(
            "DELETE FROM project_playlists WHERE project_id = ?1 AND music_id = ?2",
            params![project_id, music_id],
        )?;

        // Reorder remaining items
        self.reorder_playlist(project_id)?;

        self.conn.execute(
            "UPDATE projects SET updated_at = CURRENT_TIMESTAMP WHERE id = ?1",
            params![project_id],
        )?;

        Ok(())
    }

    pub fn reorder_playlist(&self, project_id: &str) -> AppResult<()> {
        // Get all items in order
        let mut stmt = self.conn.prepare(
            "SELECT id FROM project_playlists WHERE project_id = ?1 ORDER BY sort_order"
        )?;

        let ids: Vec<String> = stmt.query_map(params![project_id], |row| row.get(0))?
            .filter_map(|r| r.ok())
            .collect();

        // Update sort orders
        for (idx, id) in ids.iter().enumerate() {
            self.conn.execute(
                "UPDATE project_playlists SET sort_order = ?1 WHERE id = ?2",
                params![idx as i32, id],
            )?;
        }

        Ok(())
    }

    pub fn move_playlist_item(&self, project_id: &str, from_index: i32, to_index: i32) -> AppResult<()> {
        // Get current playlist
        let playlist = self.get_playlist(project_id)?;

        if from_index < 0 || from_index >= playlist.len() as i32 ||
           to_index < 0 || to_index >= playlist.len() as i32 {
            return Ok(()); // Invalid indices, do nothing
        }

        let mut new_playlist = playlist;
        let item = new_playlist.remove(from_index as usize);
        new_playlist.insert(to_index as usize, item);

        self.save_playlist(project_id, &new_playlist)?;
        Ok(())
    }
}
