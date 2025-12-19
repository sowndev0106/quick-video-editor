use rusqlite::{params, Connection};
use crate::error::AppResult;
use crate::models::{Video, Intro};

pub struct VideoRepository<'a> {
    conn: &'a Connection,
}

impl<'a> VideoRepository<'a> {
    pub fn new(conn: &'a Connection) -> Self {
        Self { conn }
    }

    pub fn insert_video(&self, video: &Video) -> AppResult<()> {
        self.conn.execute(
            "INSERT INTO videos (id, name, file_path, duration_ms, width, height, fps, file_size, thumbnail_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)",
            params![
                video.id,
                video.name,
                video.file_path,
                video.duration_ms,
                video.width,
                video.height,
                video.fps,
                video.file_size,
                video.thumbnail_path,
                video.created_at,
                video.updated_at,
            ],
        )?;
        Ok(())
    }

    pub fn get_video_by_id(&self, id: &str) -> AppResult<Option<Video>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, file_path, duration_ms, width, height, fps, file_size, thumbnail_path, created_at, updated_at
             FROM videos WHERE id = ?1"
        )?;

        let video = stmt.query_row(params![id], |row| {
            Ok(Video {
                id: row.get(0)?,
                name: row.get(1)?,
                file_path: row.get(2)?,
                duration_ms: row.get(3)?,
                width: row.get(4)?,
                height: row.get(5)?,
                fps: row.get(6)?,
                file_size: row.get(7)?,
                thumbnail_path: row.get(8)?,
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        }).optional()?;

        Ok(video)
    }

    pub fn get_all_videos(&self) -> AppResult<Vec<Video>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, file_path, duration_ms, width, height, fps, file_size, thumbnail_path, created_at, updated_at
             FROM videos ORDER BY created_at DESC"
        )?;

        let videos = stmt.query_map([], |row| {
            Ok(Video {
                id: row.get(0)?,
                name: row.get(1)?,
                file_path: row.get(2)?,
                duration_ms: row.get(3)?,
                width: row.get(4)?,
                height: row.get(5)?,
                fps: row.get(6)?,
                file_size: row.get(7)?,
                thumbnail_path: row.get(8)?,
                created_at: row.get(9)?,
                updated_at: row.get(10)?,
            })
        })?;

        let mut result = Vec::new();
        for video in videos {
            result.push(video?);
        }
        Ok(result)
    }

    pub fn delete_video(&self, id: &str) -> AppResult<()> {
        self.conn.execute("DELETE FROM videos WHERE id = ?1", params![id])?;
        Ok(())
    }

    pub fn update_video_thumbnail(&self, id: &str, thumbnail_path: &str) -> AppResult<()> {
        self.conn.execute(
            "UPDATE videos SET thumbnail_path = ?1, updated_at = CURRENT_TIMESTAMP WHERE id = ?2",
            params![thumbnail_path, id],
        )?;
        Ok(())
    }

    // Intro methods
    pub fn insert_intro(&self, intro: &Intro) -> AppResult<()> {
        self.conn.execute(
            "INSERT INTO intros (id, name, file_path, duration_ms, width, height, has_alpha, thumbnail_path, created_at, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)",
            params![
                intro.id,
                intro.name,
                intro.file_path,
                intro.duration_ms,
                intro.width,
                intro.height,
                intro.has_alpha,
                intro.thumbnail_path,
                intro.created_at,
                intro.updated_at,
            ],
        )?;
        Ok(())
    }

    pub fn get_intro_by_id(&self, id: &str) -> AppResult<Option<Intro>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, file_path, duration_ms, width, height, has_alpha, thumbnail_path, created_at, updated_at
             FROM intros WHERE id = ?1"
        )?;

        let intro = stmt.query_row(params![id], |row| {
            Ok(Intro {
                id: row.get(0)?,
                name: row.get(1)?,
                file_path: row.get(2)?,
                duration_ms: row.get(3)?,
                width: row.get(4)?,
                height: row.get(5)?,
                has_alpha: row.get(6)?,
                thumbnail_path: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        }).optional()?;

        Ok(intro)
    }

    pub fn get_all_intros(&self) -> AppResult<Vec<Intro>> {
        let mut stmt = self.conn.prepare(
            "SELECT id, name, file_path, duration_ms, width, height, has_alpha, thumbnail_path, created_at, updated_at
             FROM intros ORDER BY created_at DESC"
        )?;

        let intros = stmt.query_map([], |row| {
            Ok(Intro {
                id: row.get(0)?,
                name: row.get(1)?,
                file_path: row.get(2)?,
                duration_ms: row.get(3)?,
                width: row.get(4)?,
                height: row.get(5)?,
                has_alpha: row.get(6)?,
                thumbnail_path: row.get(7)?,
                created_at: row.get(8)?,
                updated_at: row.get(9)?,
            })
        })?;

        let mut result = Vec::new();
        for intro in intros {
            result.push(intro?);
        }
        Ok(result)
    }

    pub fn delete_intro(&self, id: &str) -> AppResult<()> {
        self.conn.execute("DELETE FROM intros WHERE id = ?1", params![id])?;
        Ok(())
    }
}

trait OptionalExt<T> {
    fn optional(self) -> Result<Option<T>, rusqlite::Error>;
}

impl<T> OptionalExt<T> for Result<T, rusqlite::Error> {
    fn optional(self) -> Result<Option<T>, rusqlite::Error> {
        match self {
            Ok(val) => Ok(Some(val)),
            Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
            Err(e) => Err(e),
        }
    }
}
