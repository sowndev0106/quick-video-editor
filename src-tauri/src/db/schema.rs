use rusqlite::Connection;
use std::path::Path;
use crate::error::{AppError, AppResult};

const MIGRATION_SQL: &str = include_str!("../../migrations/001_initial.sql");

pub fn init_database(db_path: &Path) -> AppResult<Connection> {
    // Create parent directories if they don't exist
    if let Some(parent) = db_path.parent() {
        std::fs::create_dir_all(parent)?;
    }

    let conn = Connection::open(db_path)?;

    // Enable foreign keys
    conn.execute("PRAGMA foreign_keys = ON", [])?;

    // Run migrations
    run_migrations(&conn)?;

    Ok(conn)
}

fn run_migrations(conn: &Connection) -> AppResult<()> {
    // Create migrations tracking table
    conn.execute(
        "CREATE TABLE IF NOT EXISTS _migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )",
        [],
    )?;

    // Check if initial migration has been applied
    let applied: bool = conn
        .query_row(
            "SELECT COUNT(*) > 0 FROM _migrations WHERE name = '001_initial'",
            [],
            |row| row.get(0),
        )
        .unwrap_or(false);

    if !applied {
        // Execute migration
        conn.execute_batch(MIGRATION_SQL)?;

        // Record migration
        conn.execute(
            "INSERT INTO _migrations (name) VALUES ('001_initial')",
            [],
        )?;

        tracing::info!("Applied migration: 001_initial");
    }

    Ok(())
}

pub fn get_database_path() -> AppResult<std::path::PathBuf> {
    let data_dir = dirs::data_dir()
        .ok_or_else(|| AppError::Path("Could not find data directory".to_string()))?;

    Ok(data_dir.join("quick-video-editor").join("data.db"))
}
