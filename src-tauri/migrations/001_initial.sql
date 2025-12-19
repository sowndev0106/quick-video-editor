-- Quick Video Editor Database Schema
-- Version: 001_initial

-- Videos table
CREATE TABLE IF NOT EXISTS videos (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    file_path TEXT NOT NULL UNIQUE,
    duration_ms INTEGER NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    fps REAL NOT NULL,
    file_size INTEGER NOT NULL,
    thumbnail_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Intros table
CREATE TABLE IF NOT EXISTS intros (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    file_path TEXT NOT NULL UNIQUE,
    duration_ms INTEGER NOT NULL,
    width INTEGER NOT NULL,
    height INTEGER NOT NULL,
    has_alpha BOOLEAN NOT NULL DEFAULT 0,
    thumbnail_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Music tracks table
CREATE TABLE IF NOT EXISTS music_tracks (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    artist TEXT,
    file_path TEXT NOT NULL UNIQUE,
    duration_ms INTEGER NOT NULL,
    file_size INTEGER NOT NULL,
    sample_rate INTEGER,
    bitrate INTEGER,
    waveform_data BLOB,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL DEFAULT '#6366f1',
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Music-Category junction table (many-to-many)
CREATE TABLE IF NOT EXISTS music_categories (
    music_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    PRIMARY KEY (music_id, category_id),
    FOREIGN KEY (music_id) REFERENCES music_tracks(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    video_id TEXT,
    intro_id TEXT,
    settings_json TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE SET NULL,
    FOREIGN KEY (intro_id) REFERENCES intros(id) ON DELETE SET NULL
);

-- Project playlists (songs in a project)
CREATE TABLE IF NOT EXISTS project_playlists (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    music_id TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (music_id) REFERENCES music_tracks(id) ON DELETE CASCADE
);

-- Export history
CREATE TABLE IF NOT EXISTS export_history (
    id TEXT PRIMARY KEY,
    project_id TEXT,
    output_path TEXT NOT NULL,
    resolution TEXT NOT NULL,
    bitrate INTEGER,
    duration_ms INTEGER,
    file_size INTEGER,
    status TEXT NOT NULL DEFAULT 'pending',
    error_message TEXT,
    started_at DATETIME,
    completed_at DATETIME,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_music_tracks_title ON music_tracks(title);
CREATE INDEX IF NOT EXISTS idx_music_tracks_artist ON music_tracks(artist);
CREATE INDEX IF NOT EXISTS idx_music_categories_music ON music_categories(music_id);
CREATE INDEX IF NOT EXISTS idx_music_categories_category ON music_categories(category_id);
CREATE INDEX IF NOT EXISTS idx_project_playlists_project ON project_playlists(project_id);
CREATE INDEX IF NOT EXISTS idx_export_history_status ON export_history(status);
