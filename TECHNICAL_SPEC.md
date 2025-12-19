# Quick Video Editor - Technical Specification

## 1. System Architecture

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                              TAURI APP                                   │
├─────────────────────────────────────────────────────────────────────────┤
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                        FRONTEND (React)                           │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ │  │
│  │  │   Video     │ │   Intro     │ │   Music     │ │   Export    │ │  │
│  │  │   Gallery   │ │   Gallery   │ │   Gallery   │ │   Panel     │ │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ │  │
│  │  ┌─────────────────────────────────────────────────────────────┐ │  │
│  │  │                    State Management (Zustand)                │ │  │
│  │  └─────────────────────────────────────────────────────────────┘ │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                   │                                      │
│                          Tauri IPC (invoke)                             │
│                                   │                                      │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                        BACKEND (Rust)                             │  │
│  │  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ │  │
│  │  │   File      │ │   Media     │ │   FFmpeg    │ │   Database  │ │  │
│  │  │   Manager   │ │   Analyzer  │ │   Service   │ │   Service   │ │  │
│  │  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────┘ │  │
│  └───────────────────────────────────────────────────────────────────┘  │
│                                   │                                      │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                      EXTERNAL DEPENDENCIES                        │  │
│  │  ┌─────────────────────┐    ┌─────────────────────────────────┐  │  │
│  │  │   FFmpeg (bundled)  │    │   SQLite (embedded)             │  │  │
│  │  └─────────────────────┘    └─────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Technology Stack

| Layer | Technology | Version | Purpose |
|-------|------------|---------|---------|
| Frontend | React | 18.x | UI Framework |
| Frontend | TypeScript | 5.x | Type Safety |
| Frontend | TailwindCSS | 3.x | Styling |
| Frontend | Zustand | 4.x | State Management |
| Frontend | React Query | 5.x | Server State & Caching |
| Backend | Rust | 1.75+ | Core Logic |
| Backend | Tauri | 2.x | Desktop Framework |
| Backend | SQLite | 3.x | Local Database |
| Backend | FFmpeg | 6.x | Video Processing |
| Backend | tokio | 1.x | Async Runtime |

---

## 2. Project Structure

```
quick-video-editor/
├── src/                          # React Frontend
│   ├── components/
│   │   ├── gallery/
│   │   │   ├── VideoGallery.tsx
│   │   │   ├── IntroGallery.tsx
│   │   │   ├── MusicGallery.tsx
│   │   │   ├── GalleryItem.tsx
│   │   │   └── GalleryGrid.tsx
│   │   ├── player/
│   │   │   ├── VideoPlayer.tsx
│   │   │   ├── AudioPlayer.tsx
│   │   │   ├── MiniPlayer.tsx
│   │   │   └── WaveformVisualizer.tsx
│   │   ├── selection/
│   │   │   ├── SongSelector.tsx
│   │   │   ├── RandomPicker.tsx
│   │   │   ├── SelectedList.tsx
│   │   │   └── CategoryFilter.tsx
│   │   ├── category/
│   │   │   ├── CategoryManager.tsx
│   │   │   ├── CategoryChip.tsx
│   │   │   ├── CategoryAssignDialog.tsx
│   │   │   └── CategoryColorPicker.tsx
│   │   ├── export/
│   │   │   ├── ExportSettings.tsx
│   │   │   ├── ExportProgress.tsx
│   │   │   ├── QualityPresets.tsx
│   │   │   └── BatchExportQueue.tsx
│   │   ├── layout/
│   │   │   ├── AppLayout.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── TabNavigation.tsx
│   │   │   └── StatusBar.tsx
│   │   └── ui/
│   │       ├── Button.tsx
│   │       ├── Modal.tsx
│   │       ├── Dropdown.tsx
│   │       ├── ProgressBar.tsx
│   │       ├── VirtualList.tsx
│   │       └── Toast.tsx
│   ├── hooks/
│   │   ├── useVideoGallery.ts
│   │   ├── useMusicLibrary.ts
│   │   ├── useAudioPlayer.ts
│   │   ├── useExport.ts
│   │   ├── useCategories.ts
│   │   └── useVirtualScroll.ts
│   ├── stores/
│   │   ├── videoStore.ts
│   │   ├── musicStore.ts
│   │   ├── categoryStore.ts
│   │   ├── selectionStore.ts
│   │   ├── exportStore.ts
│   │   └── settingsStore.ts
│   ├── services/
│   │   ├── tauri.ts            # Tauri IPC wrapper
│   │   ├── fileService.ts
│   │   ├── mediaService.ts
│   │   └── exportService.ts
│   ├── types/
│   │   ├── video.ts
│   │   ├── music.ts
│   │   ├── category.ts
│   │   ├── export.ts
│   │   └── common.ts
│   ├── utils/
│   │   ├── format.ts
│   │   ├── validation.ts
│   │   └── helpers.ts
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── src-tauri/                    # Rust Backend
│   ├── src/
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── video.rs
│   │   │   ├── music.rs
│   │   │   ├── category.rs
│   │   │   ├── export.rs
│   │   │   └── file.rs
│   │   ├── services/
│   │   │   ├── mod.rs
│   │   │   ├── ffmpeg.rs
│   │   │   ├── media_analyzer.rs
│   │   │   ├── thumbnail.rs
│   │   │   └── waveform.rs
│   │   ├── db/
│   │   │   ├── mod.rs
│   │   │   ├── schema.rs
│   │   │   ├── video_repo.rs
│   │   │   ├── music_repo.rs
│   │   │   └── category_repo.rs
│   │   ├── models/
│   │   │   ├── mod.rs
│   │   │   ├── video.rs
│   │   │   ├── music.rs
│   │   │   ├── category.rs
│   │   │   └── export.rs
│   │   ├── error.rs
│   │   ├── state.rs
│   │   ├── lib.rs
│   │   └── main.rs
│   ├── migrations/
│   │   └── 001_initial.sql
│   ├── Cargo.toml
│   ├── tauri.conf.json
│   └── build.rs
│
├── public/
│   └── icons/
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── vite.config.ts
└── README.md
```

---

## 3. Database Schema

### 3.1 SQLite Schema

```sql
-- migrations/001_initial.sql

-- Videos table
CREATE TABLE videos (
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
CREATE TABLE intros (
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
CREATE TABLE music_tracks (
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
CREATE TABLE categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    color TEXT NOT NULL DEFAULT '#6366f1',
    sort_order INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Music-Category junction table (many-to-many)
CREATE TABLE music_categories (
    music_id TEXT NOT NULL,
    category_id TEXT NOT NULL,
    PRIMARY KEY (music_id, category_id),
    FOREIGN KEY (music_id) REFERENCES music_tracks(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

-- Projects table
CREATE TABLE projects (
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
CREATE TABLE project_playlists (
    id TEXT PRIMARY KEY,
    project_id TEXT NOT NULL,
    music_id TEXT NOT NULL,
    sort_order INTEGER NOT NULL,
    FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
    FOREIGN KEY (music_id) REFERENCES music_tracks(id) ON DELETE CASCADE
);

-- Export history
CREATE TABLE export_history (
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
CREATE INDEX idx_music_tracks_title ON music_tracks(title);
CREATE INDEX idx_music_tracks_artist ON music_tracks(artist);
CREATE INDEX idx_music_categories_music ON music_categories(music_id);
CREATE INDEX idx_music_categories_category ON music_categories(category_id);
CREATE INDEX idx_project_playlists_project ON project_playlists(project_id);
CREATE INDEX idx_export_history_status ON export_history(status);
```

### 3.2 Entity Relationship Diagram

```
┌─────────────┐       ┌─────────────────┐       ┌─────────────┐
│   videos    │       │    projects     │       │   intros    │
├─────────────┤       ├─────────────────┤       ├─────────────┤
│ id (PK)     │◄──────│ video_id (FK)   │──────►│ id (PK)     │
│ name        │       │ intro_id (FK)   │       │ name        │
│ file_path   │       │ name            │       │ file_path   │
│ duration_ms │       │ settings_json   │       │ has_alpha   │
│ width       │       └────────┬────────┘       │ duration_ms │
│ height      │                │                └─────────────┘
└─────────────┘                │
                               │
                    ┌──────────┴──────────┐
                    │                     │
          ┌─────────▼─────────┐  ┌────────▼────────┐
          │ project_playlists │  │  export_history │
          ├───────────────────┤  ├─────────────────┤
          │ project_id (FK)   │  │ project_id (FK) │
          │ music_id (FK)     │  │ output_path     │
          │ sort_order        │  │ resolution      │
          └─────────┬─────────┘  │ status          │
                    │            └─────────────────┘
                    │
          ┌─────────▼─────────┐
          │   music_tracks    │
          ├───────────────────┤
          │ id (PK)           │◄─────┐
          │ title             │      │
          │ artist            │      │
          │ file_path         │      │
          │ duration_ms       │      │
          └─────────┬─────────┘      │
                    │                │
          ┌─────────▼─────────┐      │
          │ music_categories  │      │
          ├───────────────────┤      │
          │ music_id (FK)     │──────┘
          │ category_id (FK)  │──────┐
          └───────────────────┘      │
                                     │
          ┌──────────────────────────┘
          │
          ▼
┌─────────────────┐
│   categories    │
├─────────────────┤
│ id (PK)         │
│ name            │
│ color           │
│ sort_order      │
└─────────────────┘
```

---

## 4. API Design (Tauri Commands)

### 4.1 Video Commands

```rust
// src-tauri/src/commands/video.rs

#[tauri::command]
pub async fn import_video(file_path: String) -> Result<Video, AppError>;

#[tauri::command]
pub async fn get_all_videos() -> Result<Vec<Video>, AppError>;

#[tauri::command]
pub async fn get_video(id: String) -> Result<Video, AppError>;

#[tauri::command]
pub async fn delete_video(id: String) -> Result<(), AppError>;

#[tauri::command]
pub async fn generate_thumbnail(video_id: String) -> Result<String, AppError>;
```

### 4.2 Music Commands

```rust
// src-tauri/src/commands/music.rs

#[tauri::command]
pub async fn import_music(file_paths: Vec<String>) -> Result<Vec<MusicTrack>, AppError>;

#[tauri::command]
pub async fn import_music_folder(folder_path: String) -> Result<Vec<MusicTrack>, AppError>;

#[tauri::command]
pub async fn get_all_music(
    page: u32,
    per_page: u32,
    search: Option<String>,
    category_ids: Option<Vec<String>>,
    category_filter_mode: Option<String>, // "AND" | "OR"
    sort_by: Option<String>,
    sort_order: Option<String>,
) -> Result<PaginatedResult<MusicTrack>, AppError>;

#[tauri::command]
pub async fn get_music(id: String) -> Result<MusicTrack, AppError>;

#[tauri::command]
pub async fn delete_music(ids: Vec<String>) -> Result<(), AppError>;

#[tauri::command]
pub async fn get_random_music(
    count: u32,
    category_ids: Option<Vec<String>>,
    exclude_ids: Option<Vec<String>>,
) -> Result<Vec<MusicTrack>, AppError>;

#[tauri::command]
pub async fn generate_waveform(music_id: String) -> Result<Vec<f32>, AppError>;
```

### 4.3 Category Commands

```rust
// src-tauri/src/commands/category.rs

#[tauri::command]
pub async fn create_category(name: String, color: String) -> Result<Category, AppError>;

#[tauri::command]
pub async fn update_category(id: String, name: String, color: String) -> Result<Category, AppError>;

#[tauri::command]
pub async fn delete_category(id: String) -> Result<(), AppError>;

#[tauri::command]
pub async fn get_all_categories() -> Result<Vec<CategoryWithCount>, AppError>;

#[tauri::command]
pub async fn assign_categories(
    music_ids: Vec<String>,
    category_ids: Vec<String>,
) -> Result<(), AppError>;

#[tauri::command]
pub async fn remove_categories(
    music_id: String,
    category_ids: Vec<String>,
) -> Result<(), AppError>;

#[tauri::command]
pub async fn get_music_categories(music_id: String) -> Result<Vec<Category>, AppError>;
```

### 4.4 Export Commands

```rust
// src-tauri/src/commands/export.rs

#[derive(Serialize, Deserialize)]
pub struct ExportSettings {
    pub video_id: String,
    pub intro_id: Option<String>,
    pub music_ids: Vec<String>,
    pub output_path: String,
    pub resolution: Resolution,
    pub bitrate: u32,
    pub fps: u32,
    pub intro_position: IntroPosition,
    pub loop_mode: LoopMode,
    pub aspect_ratio_handling: AspectRatioHandling,
}

#[derive(Serialize, Deserialize)]
pub enum Resolution {
    P480,   // 854x480
    P720,   // 1280x720
    P1080,  // 1920x1080
    P1440,  // 2560x1440
    P4K,    // 3840x2160
}

#[derive(Serialize, Deserialize)]
pub enum AspectRatioHandling {
    Crop,
    Letterbox,
    BlurBackground,
}

#[tauri::command]
pub async fn start_export(
    settings: ExportSettings,
    window: tauri::Window,
) -> Result<String, AppError>; // Returns export job ID

#[tauri::command]
pub async fn cancel_export(job_id: String) -> Result<(), AppError>;

#[tauri::command]
pub async fn get_export_progress(job_id: String) -> Result<ExportProgress, AppError>;

#[tauri::command]
pub async fn batch_export(
    settings_list: Vec<ExportSettings>,
    window: tauri::Window,
) -> Result<Vec<String>, AppError>; // Returns list of job IDs

#[tauri::command]
pub async fn estimate_output_size(settings: ExportSettings) -> Result<u64, AppError>;
```

---

## 5. FFmpeg Integration

### 5.1 FFmpeg Service

```rust
// src-tauri/src/services/ffmpeg.rs

use std::process::{Command, Stdio};
use tokio::process::Command as AsyncCommand;

pub struct FFmpegService {
    ffmpeg_path: PathBuf,
    ffprobe_path: PathBuf,
}

impl FFmpegService {
    /// Get media information using ffprobe
    pub async fn probe(&self, file_path: &Path) -> Result<MediaInfo, FFmpegError> {
        let output = AsyncCommand::new(&self.ffprobe_path)
            .args([
                "-v", "quiet",
                "-print_format", "json",
                "-show_format",
                "-show_streams",
                file_path.to_str().unwrap(),
            ])
            .output()
            .await?;

        let info: FFprobeOutput = serde_json::from_slice(&output.stdout)?;
        Ok(MediaInfo::from(info))
    }

    /// Generate video thumbnail
    pub async fn generate_thumbnail(
        &self,
        video_path: &Path,
        output_path: &Path,
        timestamp: f64,
    ) -> Result<(), FFmpegError> {
        AsyncCommand::new(&self.ffmpeg_path)
            .args([
                "-ss", &timestamp.to_string(),
                "-i", video_path.to_str().unwrap(),
                "-vframes", "1",
                "-q:v", "2",
                "-y",
                output_path.to_str().unwrap(),
            ])
            .output()
            .await?;
        Ok(())
    }

    /// Generate audio waveform data
    pub async fn generate_waveform(
        &self,
        audio_path: &Path,
        samples: usize,
    ) -> Result<Vec<f32>, FFmpegError> {
        // Extract audio peaks for visualization
        let output = AsyncCommand::new(&self.ffmpeg_path)
            .args([
                "-i", audio_path.to_str().unwrap(),
                "-ac", "1",
                "-filter:a", &format!("aresample=8000,asetnsamples=n={}", samples),
                "-f", "f32le",
                "-",
            ])
            .output()
            .await?;

        let samples: Vec<f32> = output.stdout
            .chunks_exact(4)
            .map(|chunk| f32::from_le_bytes(chunk.try_into().unwrap()))
            .collect();

        Ok(samples)
    }

    /// Export final video
    pub async fn export_video(
        &self,
        settings: &ExportSettings,
        progress_callback: impl Fn(f64) + Send + 'static,
    ) -> Result<(), FFmpegError> {
        // Build complex filter for:
        // 1. Loop video to match audio duration
        // 2. Scale/crop to 16:9
        // 3. Overlay intro
        // 4. Concat all audio tracks

        let filter_complex = self.build_filter_complex(settings)?;
        let (width, height) = settings.resolution.dimensions();

        let mut cmd = AsyncCommand::new(&self.ffmpeg_path);

        // Input: video
        cmd.args(["-stream_loop", "-1", "-i", &settings.video_path]);

        // Input: intro (if exists)
        if let Some(intro_path) = &settings.intro_path {
            cmd.args(["-i", intro_path]);
        }

        // Input: all audio files
        for music_path in &settings.music_paths {
            cmd.args(["-i", music_path]);
        }

        // Filter complex
        cmd.args(["-filter_complex", &filter_complex]);

        // Output settings (YouTube optimized)
        cmd.args([
            "-map", "[vout]",
            "-map", "[aout]",
            "-c:v", "libx264",
            "-preset", "medium",
            "-crf", "18",
            "-profile:v", "high",
            "-level", "4.2",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", &format!("{}k", settings.audio_bitrate),
            "-ar", "48000",
            "-ac", "2",
            "-movflags", "+faststart",
            "-y",
            &settings.output_path,
        ]);

        // Execute with progress monitoring
        self.execute_with_progress(cmd, progress_callback).await
    }

    fn build_filter_complex(&self, settings: &ExportSettings) -> Result<String, FFmpegError> {
        let (width, height) = settings.resolution.dimensions();
        let total_duration = settings.total_audio_duration_ms as f64 / 1000.0;

        let mut filters = Vec::new();

        // Scale video to 16:9
        let scale_filter = match settings.aspect_ratio_handling {
            AspectRatioHandling::Crop => {
                format!(
                    "[0:v]scale={}:{}:force_original_aspect_ratio=increase,crop={}:{}[scaled]",
                    width, height, width, height
                )
            }
            AspectRatioHandling::Letterbox => {
                format!(
                    "[0:v]scale={}:{}:force_original_aspect_ratio=decrease,pad={}:{}:(ow-iw)/2:(oh-ih)/2[scaled]",
                    width, height, width, height
                )
            }
            AspectRatioHandling::BlurBackground => {
                format!(
                    "[0:v]split[original][blur];[blur]scale={}:{},boxblur=20:20[bg];[original]scale={}:{}:force_original_aspect_ratio=decrease[fg];[bg][fg]overlay=(W-w)/2:(H-h)/2[scaled]",
                    width, height, width, height
                )
            }
        };
        filters.push(scale_filter);

        // Trim to total duration
        filters.push(format!("[scaled]trim=duration={}[trimmed]", total_duration));

        // Overlay intro if exists
        if settings.intro_path.is_some() {
            filters.push(format!(
                "[1:v]scale={}:{}[intro_scaled];[trimmed][intro_scaled]overlay=0:0:enable='between(t,0,{})'[vout]",
                width, height, settings.intro_duration_ms as f64 / 1000.0
            ));
        } else {
            filters.push("[trimmed]copy[vout]".to_string());
        }

        // Concat all audio
        let audio_inputs: String = settings.music_paths
            .iter()
            .enumerate()
            .map(|(i, _)| {
                let input_idx = if settings.intro_path.is_some() { i + 2 } else { i + 1 };
                format!("[{}:a]", input_idx)
            })
            .collect();

        filters.push(format!(
            "{}concat=n={}:v=0:a=1[aout]",
            audio_inputs,
            settings.music_paths.len()
        ));

        Ok(filters.join(";"))
    }
}
```

### 5.2 Resolution Definitions

```rust
// src-tauri/src/models/export.rs

#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum Resolution {
    P480,
    P720,
    P1080,
    P1440,
    P4K,
}

impl Resolution {
    pub fn dimensions(&self) -> (u32, u32) {
        match self {
            Resolution::P480 => (854, 480),
            Resolution::P720 => (1280, 720),
            Resolution::P1080 => (1920, 1080),
            Resolution::P1440 => (2560, 1440),
            Resolution::P4K => (3840, 2160),
        }
    }

    pub fn recommended_video_bitrate(&self) -> u32 {
        match self {
            Resolution::P480 => 2_500_000,   // 2.5 Mbps
            Resolution::P720 => 5_000_000,   // 5 Mbps
            Resolution::P1080 => 8_000_000,  // 8 Mbps
            Resolution::P1440 => 16_000_000, // 16 Mbps
            Resolution::P4K => 40_000_000,   // 40 Mbps
        }
    }

    pub fn recommended_audio_bitrate(&self) -> u32 {
        match self {
            Resolution::P480 => 128,
            Resolution::P720 => 192,
            Resolution::P1080 => 256,
            Resolution::P1440 => 320,
            Resolution::P4K => 384,
        }
    }
}
```

---

## 6. Frontend State Management

### 6.1 Music Store (Zustand)

```typescript
// src/stores/musicStore.ts

import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { MusicTrack, Category, PaginatedResult } from '@/types';
import { musicService } from '@/services/musicService';

interface MusicFilters {
  search: string;
  categoryIds: string[];
  categoryFilterMode: 'AND' | 'OR';
  sortBy: 'title' | 'artist' | 'duration' | 'created_at';
  sortOrder: 'asc' | 'desc';
  durationRange: [number, number] | null;
}

interface MusicState {
  // Data
  tracks: MusicTrack[];
  totalCount: number;
  currentPage: number;
  perPage: number;

  // Filters
  filters: MusicFilters;

  // Selection
  selectedIds: Set<string>;

  // Player
  playingTrackId: string | null;

  // Loading states
  isLoading: boolean;
  isImporting: boolean;

  // Actions
  fetchTracks: () => Promise<void>;
  importTracks: (filePaths: string[]) => Promise<void>;
  importFolder: (folderPath: string) => Promise<void>;
  deleteTracks: (ids: string[]) => Promise<void>;

  setFilter: <K extends keyof MusicFilters>(key: K, value: MusicFilters[K]) => void;
  resetFilters: () => void;

  toggleSelection: (id: string) => void;
  selectAll: () => void;
  clearSelection: () => void;
  selectRandom: (count: number) => Promise<void>;

  setPlayingTrack: (id: string | null) => void;

  setPage: (page: number) => void;
}

const defaultFilters: MusicFilters = {
  search: '',
  categoryIds: [],
  categoryFilterMode: 'OR',
  sortBy: 'created_at',
  sortOrder: 'desc',
  durationRange: null,
};

export const useMusicStore = create<MusicState>()(
  immer((set, get) => ({
    tracks: [],
    totalCount: 0,
    currentPage: 1,
    perPage: 50,
    filters: defaultFilters,
    selectedIds: new Set(),
    playingTrackId: null,
    isLoading: false,
    isImporting: false,

    fetchTracks: async () => {
      set({ isLoading: true });
      try {
        const { filters, currentPage, perPage } = get();
        const result = await musicService.getAll({
          page: currentPage,
          perPage,
          ...filters,
        });
        set({
          tracks: result.data,
          totalCount: result.total,
          isLoading: false,
        });
      } catch (error) {
        set({ isLoading: false });
        throw error;
      }
    },

    importTracks: async (filePaths) => {
      set({ isImporting: true });
      try {
        await musicService.import(filePaths);
        await get().fetchTracks();
      } finally {
        set({ isImporting: false });
      }
    },

    importFolder: async (folderPath) => {
      set({ isImporting: true });
      try {
        await musicService.importFolder(folderPath);
        await get().fetchTracks();
      } finally {
        set({ isImporting: false });
      }
    },

    deleteTracks: async (ids) => {
      await musicService.delete(ids);
      set((state) => {
        ids.forEach((id) => state.selectedIds.delete(id));
      });
      await get().fetchTracks();
    },

    setFilter: (key, value) => {
      set((state) => {
        state.filters[key] = value;
        state.currentPage = 1;
      });
      get().fetchTracks();
    },

    resetFilters: () => {
      set({ filters: defaultFilters, currentPage: 1 });
      get().fetchTracks();
    },

    toggleSelection: (id) => {
      set((state) => {
        if (state.selectedIds.has(id)) {
          state.selectedIds.delete(id);
        } else {
          state.selectedIds.add(id);
        }
      });
    },

    selectAll: () => {
      set((state) => {
        state.tracks.forEach((track) => state.selectedIds.add(track.id));
      });
    },

    clearSelection: () => {
      set({ selectedIds: new Set() });
    },

    selectRandom: async (count) => {
      const { filters, selectedIds } = get();
      const randomTracks = await musicService.getRandom({
        count,
        categoryIds: filters.categoryIds,
        excludeIds: Array.from(selectedIds),
      });
      set((state) => {
        randomTracks.forEach((track) => state.selectedIds.add(track.id));
      });
    },

    setPlayingTrack: (id) => {
      set({ playingTrackId: id });
    },

    setPage: (page) => {
      set({ currentPage: page });
      get().fetchTracks();
    },
  }))
);
```

### 6.2 Category Store

```typescript
// src/stores/categoryStore.ts

import { create } from 'zustand';
import { Category, CategoryWithCount } from '@/types';
import { categoryService } from '@/services/categoryService';

interface CategoryState {
  categories: CategoryWithCount[];
  isLoading: boolean;

  fetchCategories: () => Promise<void>;
  createCategory: (name: string, color: string) => Promise<Category>;
  updateCategory: (id: string, name: string, color: string) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  assignCategories: (musicIds: string[], categoryIds: string[]) => Promise<void>;
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categories: [],
  isLoading: false,

  fetchCategories: async () => {
    set({ isLoading: true });
    try {
      const categories = await categoryService.getAll();
      set({ categories, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createCategory: async (name, color) => {
    const category = await categoryService.create(name, color);
    await get().fetchCategories();
    return category;
  },

  updateCategory: async (id, name, color) => {
    await categoryService.update(id, name, color);
    await get().fetchCategories();
  },

  deleteCategory: async (id) => {
    await categoryService.delete(id);
    await get().fetchCategories();
  },

  assignCategories: async (musicIds, categoryIds) => {
    await categoryService.assign(musicIds, categoryIds);
    await get().fetchCategories();
  },
}));
```

### 6.3 Export Store

```typescript
// src/stores/exportStore.ts

import { create } from 'zustand';
import { ExportSettings, ExportJob, ExportProgress } from '@/types';
import { exportService } from '@/services/exportService';

interface ExportState {
  // Current export settings
  settings: Partial<ExportSettings>;

  // Export queue
  jobs: ExportJob[];
  activeJobId: string | null;

  // Actions
  updateSettings: (settings: Partial<ExportSettings>) => void;
  resetSettings: () => void;

  startExport: () => Promise<string>;
  startBatchExport: (settingsList: ExportSettings[]) => Promise<void>;
  cancelExport: (jobId: string) => Promise<void>;

  updateJobProgress: (jobId: string, progress: ExportProgress) => void;

  estimateSize: () => Promise<number>;
}

const defaultSettings: Partial<ExportSettings> = {
  resolution: 'P1080',
  fps: 30,
  aspectRatioHandling: 'Crop',
  introPosition: 'Start',
};

export const useExportStore = create<ExportState>((set, get) => ({
  settings: defaultSettings,
  jobs: [],
  activeJobId: null,

  updateSettings: (newSettings) => {
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    }));
  },

  resetSettings: () => {
    set({ settings: defaultSettings });
  },

  startExport: async () => {
    const { settings } = get();
    const jobId = await exportService.start(settings as ExportSettings);

    set((state) => ({
      jobs: [...state.jobs, { id: jobId, status: 'running', progress: 0 }],
      activeJobId: jobId,
    }));

    return jobId;
  },

  startBatchExport: async (settingsList) => {
    const jobIds = await exportService.batch(settingsList);

    set((state) => ({
      jobs: [
        ...state.jobs,
        ...jobIds.map((id) => ({ id, status: 'pending' as const, progress: 0 })),
      ],
    }));
  },

  cancelExport: async (jobId) => {
    await exportService.cancel(jobId);
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId ? { ...job, status: 'cancelled' as const } : job
      ),
    }));
  },

  updateJobProgress: (jobId, progress) => {
    set((state) => ({
      jobs: state.jobs.map((job) =>
        job.id === jobId
          ? { ...job, progress: progress.percent, status: progress.status }
          : job
      ),
    }));
  },

  estimateSize: async () => {
    const { settings } = get();
    return exportService.estimateSize(settings as ExportSettings);
  },
}));
```

---

## 7. Key Components

### 7.1 Virtual List for 1000+ Items

```typescript
// src/components/ui/VirtualList.tsx

import { useVirtualizer } from '@tanstack/react-virtual';
import { useRef, useCallback } from 'react';

interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  overscan?: number;
  className?: string;
}

export function VirtualList<T>({
  items,
  itemHeight,
  renderItem,
  overscan = 5,
  className,
}: VirtualListProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => itemHeight,
    overscan,
  });

  return (
    <div ref={parentRef} className={`overflow-auto ${className}`}>
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualItem) => (
          <div
            key={virtualItem.key}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${virtualItem.size}px`,
              transform: `translateY(${virtualItem.start}px)`,
            }}
          >
            {renderItem(items[virtualItem.index], virtualItem.index)}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 7.2 Music Gallery Item

```typescript
// src/components/gallery/MusicGalleryItem.tsx

import { memo } from 'react';
import { MusicTrack } from '@/types';
import { useMusicStore } from '@/stores/musicStore';
import { CategoryChip } from '@/components/category/CategoryChip';
import { formatDuration } from '@/utils/format';

interface MusicGalleryItemProps {
  track: MusicTrack;
  isSelected: boolean;
  isPlaying: boolean;
}

export const MusicGalleryItem = memo(function MusicGalleryItem({
  track,
  isSelected,
  isPlaying,
}: MusicGalleryItemProps) {
  const { toggleSelection, setPlayingTrack } = useMusicStore();

  return (
    <div
      className={`
        flex items-center gap-3 p-3 rounded-lg cursor-pointer
        transition-colors duration-150
        ${isSelected ? 'bg-indigo-100 border-indigo-500' : 'bg-white hover:bg-gray-50'}
        ${isPlaying ? 'ring-2 ring-indigo-500' : ''}
      `}
      onClick={() => toggleSelection(track.id)}
    >
      {/* Checkbox */}
      <input
        type="checkbox"
        checked={isSelected}
        onChange={() => toggleSelection(track.id)}
        className="w-5 h-5 rounded border-gray-300"
      />

      {/* Play button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setPlayingTrack(isPlaying ? null : track.id);
        }}
        className="w-10 h-10 flex items-center justify-center rounded-full bg-indigo-500 text-white hover:bg-indigo-600"
      >
        {isPlaying ? '⏸' : '▶'}
      </button>

      {/* Track info */}
      <div className="flex-1 min-w-0">
        <h3 className="font-medium text-gray-900 truncate">{track.title}</h3>
        <p className="text-sm text-gray-500 truncate">{track.artist || 'Unknown Artist'}</p>

        {/* Categories */}
        <div className="flex gap-1 mt-1 flex-wrap">
          {track.categories.map((category) => (
            <CategoryChip key={category.id} category={category} size="sm" />
          ))}
        </div>
      </div>

      {/* Duration */}
      <span className="text-sm text-gray-500 tabular-nums">
        {formatDuration(track.duration_ms)}
      </span>
    </div>
  );
});
```

### 7.3 Category Filter

```typescript
// src/components/selection/CategoryFilter.tsx

import { useCategoryStore } from '@/stores/categoryStore';
import { useMusicStore } from '@/stores/musicStore';
import { CategoryChip } from '@/components/category/CategoryChip';

export function CategoryFilter() {
  const { categories } = useCategoryStore();
  const { filters, setFilter } = useMusicStore();

  const toggleCategory = (categoryId: string) => {
    const newIds = filters.categoryIds.includes(categoryId)
      ? filters.categoryIds.filter((id) => id !== categoryId)
      : [...filters.categoryIds, categoryId];
    setFilter('categoryIds', newIds);
  };

  return (
    <div className="space-y-3">
      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <CategoryChip
            key={category.id}
            category={category}
            isActive={filters.categoryIds.includes(category.id)}
            onClick={() => toggleCategory(category.id)}
            showCount
          />
        ))}
      </div>

      {/* Filter mode toggle */}
      {filters.categoryIds.length > 1 && (
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">Filter mode:</span>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="filterMode"
              checked={filters.categoryFilterMode === 'OR'}
              onChange={() => setFilter('categoryFilterMode', 'OR')}
            />
            <span>Any (OR)</span>
          </label>
          <label className="flex items-center gap-1">
            <input
              type="radio"
              name="filterMode"
              checked={filters.categoryFilterMode === 'AND'}
              onChange={() => setFilter('categoryFilterMode', 'AND')}
            />
            <span>All (AND)</span>
          </label>
        </div>
      )}
    </div>
  );
}
```

---

## 8. Performance Optimizations

### 8.1 Rust-side Optimizations

```rust
// Parallel processing for batch operations
use rayon::prelude::*;

impl MusicRepository {
    pub async fn import_batch(&self, file_paths: Vec<PathBuf>) -> Result<Vec<MusicTrack>> {
        // Process files in parallel
        let tracks: Vec<MusicTrack> = file_paths
            .par_iter()
            .filter_map(|path| {
                self.process_audio_file(path).ok()
            })
            .collect();

        // Batch insert to database
        self.db.batch_insert(&tracks).await?;

        Ok(tracks)
    }
}

// Streaming for large file operations
impl FFmpegService {
    pub async fn export_with_streaming(
        &self,
        settings: &ExportSettings,
        progress_tx: mpsc::Sender<ExportProgress>,
    ) -> Result<()> {
        // Use async streaming to avoid blocking
        let mut child = AsyncCommand::new(&self.ffmpeg_path)
            .args(self.build_args(settings))
            .stderr(Stdio::piped())
            .spawn()?;

        let stderr = child.stderr.take().unwrap();
        let reader = BufReader::new(stderr);

        // Stream progress updates
        let mut lines = reader.lines();
        while let Some(line) = lines.next_line().await? {
            if let Some(progress) = self.parse_progress(&line) {
                progress_tx.send(progress).await?;
            }
        }

        child.wait().await?;
        Ok(())
    }
}
```

### 8.2 Frontend Optimizations

```typescript
// src/hooks/useVirtualScroll.ts

import { useCallback, useMemo, useRef, useState } from 'react';

interface UseVirtualScrollOptions {
  itemCount: number;
  itemHeight: number;
  containerHeight: number;
  overscan?: number;
}

export function useVirtualScroll({
  itemCount,
  itemHeight,
  containerHeight,
  overscan = 3,
}: UseVirtualScrollOptions) {
  const [scrollTop, setScrollTop] = useState(0);

  const visibleRange = useMemo(() => {
    const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const endIndex = Math.min(
      itemCount - 1,
      Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
    );
    return { startIndex, endIndex };
  }, [scrollTop, itemHeight, containerHeight, itemCount, overscan]);

  const totalHeight = itemCount * itemHeight;

  const onScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    setScrollTop(e.currentTarget.scrollTop);
  }, []);

  return {
    visibleRange,
    totalHeight,
    onScroll,
    getItemStyle: (index: number) => ({
      position: 'absolute' as const,
      top: index * itemHeight,
      height: itemHeight,
      width: '100%',
    }),
  };
}
```

### 8.3 Caching Strategy

```typescript
// src/services/cacheService.ts

import { LRUCache } from 'lru-cache';

// Thumbnail cache
const thumbnailCache = new LRUCache<string, string>({
  max: 500,
  ttl: 1000 * 60 * 60, // 1 hour
});

// Waveform cache
const waveformCache = new LRUCache<string, Float32Array>({
  max: 100,
  ttl: 1000 * 60 * 30, // 30 minutes
});

export const cacheService = {
  getThumbnail: async (videoId: string): Promise<string> => {
    const cached = thumbnailCache.get(videoId);
    if (cached) return cached;

    const thumbnail = await invoke<string>('generate_thumbnail', { videoId });
    thumbnailCache.set(videoId, thumbnail);
    return thumbnail;
  },

  getWaveform: async (musicId: string): Promise<Float32Array> => {
    const cached = waveformCache.get(musicId);
    if (cached) return cached;

    const data = await invoke<number[]>('generate_waveform', { musicId });
    const waveform = new Float32Array(data);
    waveformCache.set(musicId, waveform);
    return waveform;
  },
};
```

---

## 9. Error Handling

### 9.1 Rust Error Types

```rust
// src-tauri/src/error.rs

use thiserror::Error;

#[derive(Error, Debug)]
pub enum AppError {
    #[error("Database error: {0}")]
    Database(#[from] rusqlite::Error),

    #[error("FFmpeg error: {0}")]
    FFmpeg(String),

    #[error("File not found: {0}")]
    FileNotFound(String),

    #[error("Invalid file format: {0}")]
    InvalidFormat(String),

    #[error("Export cancelled")]
    ExportCancelled,

    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Serialization error: {0}")]
    Serialization(#[from] serde_json::Error),
}

impl serde::Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}
```

### 9.2 Frontend Error Handling

```typescript
// src/hooks/useErrorHandler.ts

import { useCallback } from 'react';
import { toast } from '@/components/ui/Toast';

export function useErrorHandler() {
  const handleError = useCallback((error: unknown) => {
    console.error(error);

    let message = 'An unexpected error occurred';

    if (error instanceof Error) {
      message = error.message;
    } else if (typeof error === 'string') {
      message = error;
    }

    // Map known errors to user-friendly messages
    const errorMessages: Record<string, string> = {
      'File not found': 'The selected file could not be found. It may have been moved or deleted.',
      'Invalid file format': 'This file format is not supported.',
      'Export cancelled': 'Export was cancelled.',
      'FFmpeg error': 'Video processing failed. Please try again.',
    };

    for (const [key, friendlyMessage] of Object.entries(errorMessages)) {
      if (message.includes(key)) {
        message = friendlyMessage;
        break;
      }
    }

    toast.error(message);
  }, []);

  return { handleError };
}
```

---

## 10. Testing Strategy

### 10.1 Rust Unit Tests

```rust
// src-tauri/src/services/ffmpeg_test.rs

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[tokio::test]
    async fn test_probe_video() {
        let service = FFmpegService::new().unwrap();
        let result = service.probe(Path::new("tests/fixtures/sample.mp4")).await;

        assert!(result.is_ok());
        let info = result.unwrap();
        assert_eq!(info.width, 1920);
        assert_eq!(info.height, 1080);
    }

    #[tokio::test]
    async fn test_generate_thumbnail() {
        let service = FFmpegService::new().unwrap();
        let temp_dir = tempdir().unwrap();
        let output_path = temp_dir.path().join("thumb.jpg");

        let result = service
            .generate_thumbnail(
                Path::new("tests/fixtures/sample.mp4"),
                &output_path,
                1.0,
            )
            .await;

        assert!(result.is_ok());
        assert!(output_path.exists());
    }

    #[tokio::test]
    async fn test_build_filter_complex() {
        let service = FFmpegService::new().unwrap();
        let settings = ExportSettings {
            resolution: Resolution::P1080,
            aspect_ratio_handling: AspectRatioHandling::Crop,
            ..Default::default()
        };

        let filter = service.build_filter_complex(&settings).unwrap();
        assert!(filter.contains("scale=1920:1080"));
        assert!(filter.contains("crop=1920:1080"));
    }
}
```

### 10.2 Frontend Tests

```typescript
// src/stores/musicStore.test.ts

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useMusicStore } from './musicStore';
import { musicService } from '@/services/musicService';

vi.mock('@/services/musicService');

describe('MusicStore', () => {
  beforeEach(() => {
    useMusicStore.setState({
      tracks: [],
      selectedIds: new Set(),
      filters: {
        search: '',
        categoryIds: [],
        categoryFilterMode: 'OR',
        sortBy: 'created_at',
        sortOrder: 'desc',
        durationRange: null,
      },
    });
  });

  it('should toggle selection', () => {
    const { toggleSelection } = useMusicStore.getState();

    toggleSelection('track-1');
    expect(useMusicStore.getState().selectedIds.has('track-1')).toBe(true);

    toggleSelection('track-1');
    expect(useMusicStore.getState().selectedIds.has('track-1')).toBe(false);
  });

  it('should fetch tracks with filters', async () => {
    const mockTracks = [{ id: '1', title: 'Test Track' }];
    vi.mocked(musicService.getAll).mockResolvedValue({
      data: mockTracks,
      total: 1,
      page: 1,
      perPage: 50,
    });

    const { fetchTracks, setFilter } = useMusicStore.getState();

    setFilter('search', 'test');
    await fetchTracks();

    expect(musicService.getAll).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'test' })
    );
    expect(useMusicStore.getState().tracks).toEqual(mockTracks);
  });

  it('should select random tracks', async () => {
    const mockRandomTracks = [
      { id: '1', title: 'Random 1' },
      { id: '2', title: 'Random 2' },
    ];
    vi.mocked(musicService.getRandom).mockResolvedValue(mockRandomTracks);

    const { selectRandom } = useMusicStore.getState();
    await selectRandom(2);

    const { selectedIds } = useMusicStore.getState();
    expect(selectedIds.size).toBe(2);
    expect(selectedIds.has('1')).toBe(true);
    expect(selectedIds.has('2')).toBe(true);
  });
});
```

---

## 11. Deployment & Distribution

### 11.1 Build Configuration

```json
// src-tauri/tauri.conf.json
{
  "productName": "Quick Video Editor",
  "version": "1.0.0",
  "identifier": "com.quickvideoeditor.app",
  "build": {
    "beforeBuildCommand": "npm run build",
    "beforeDevCommand": "npm run dev",
    "frontendDist": "../dist"
  },
  "bundle": {
    "active": true,
    "targets": ["msi", "deb", "rpm", "dmg"],
    "icon": ["icons/icon.ico", "icons/icon.png"],
    "resources": ["ffmpeg/*"],
    "windows": {
      "wix": {
        "language": ["en-US", "vi-VN"]
      }
    },
    "macOS": {
      "minimumSystemVersion": "10.15"
    },
    "linux": {
      "deb": {
        "depends": ["libwebkit2gtk-4.1-0", "libgtk-3-0"]
      }
    }
  },
  "security": {
    "csp": "default-src 'self'; img-src 'self' asset: blob:; media-src 'self' asset: blob:"
  }
}
```

### 11.2 FFmpeg Bundling

```rust
// src-tauri/build.rs

use std::env;
use std::fs;
use std::path::PathBuf;

fn main() {
    // Bundle FFmpeg binaries
    let target_os = env::var("CARGO_CFG_TARGET_OS").unwrap();
    let ffmpeg_dir = PathBuf::from("ffmpeg");

    let ffmpeg_binary = match target_os.as_str() {
        "windows" => "ffmpeg.exe",
        "macos" => "ffmpeg",
        "linux" => "ffmpeg",
        _ => panic!("Unsupported OS"),
    };

    let ffprobe_binary = match target_os.as_str() {
        "windows" => "ffprobe.exe",
        "macos" => "ffprobe",
        "linux" => "ffprobe",
        _ => panic!("Unsupported OS"),
    };

    // Copy binaries to resource directory
    let out_dir = PathBuf::from(env::var("OUT_DIR").unwrap());
    fs::copy(
        ffmpeg_dir.join(target_os.as_str()).join(ffmpeg_binary),
        out_dir.join(ffmpeg_binary),
    ).expect("Failed to copy ffmpeg");

    fs::copy(
        ffmpeg_dir.join(target_os.as_str()).join(ffprobe_binary),
        out_dir.join(ffprobe_binary),
    ).expect("Failed to copy ffprobe");

    tauri_build::build()
}
```

---

## 12. Security Considerations

### 12.1 File Access

```rust
// Validate file paths before operations
impl FileService {
    pub fn validate_path(&self, path: &Path) -> Result<(), AppError> {
        // Ensure path is within allowed directories
        let canonical = path.canonicalize()?;

        let allowed_dirs = [
            dirs::home_dir().unwrap(),
            dirs::document_dir().unwrap(),
            dirs::download_dir().unwrap(),
        ];

        if !allowed_dirs.iter().any(|dir| canonical.starts_with(dir)) {
            return Err(AppError::FileNotFound(
                "Access to this location is not allowed".into()
            ));
        }

        Ok(())
    }
}
```

### 12.2 Input Validation

```rust
// Validate export settings
impl ExportSettings {
    pub fn validate(&self) -> Result<(), AppError> {
        // Validate resolution
        if !matches!(
            self.resolution,
            Resolution::P480 | Resolution::P720 | Resolution::P1080 |
            Resolution::P1440 | Resolution::P4K
        ) {
            return Err(AppError::InvalidFormat("Invalid resolution".into()));
        }

        // Validate FPS
        if ![24, 30, 60].contains(&self.fps) {
            return Err(AppError::InvalidFormat("Invalid FPS".into()));
        }

        // Validate music count
        if self.music_ids.len() > 100 {
            return Err(AppError::InvalidFormat(
                "Maximum 100 songs per video".into()
            ));
        }

        Ok(())
    }
}
```

---

## 13. Monitoring & Logging

```rust
// src-tauri/src/main.rs

use tracing::{info, error, Level};
use tracing_subscriber::FmtSubscriber;

fn setup_logging() {
    let subscriber = FmtSubscriber::builder()
        .with_max_level(Level::INFO)
        .with_file(true)
        .with_line_number(true)
        .with_target(false)
        .finish();

    tracing::subscriber::set_global_default(subscriber)
        .expect("Failed to set subscriber");
}

// Usage in commands
#[tauri::command]
pub async fn start_export(settings: ExportSettings) -> Result<String, AppError> {
    info!(
        video_id = %settings.video_id,
        music_count = settings.music_ids.len(),
        resolution = ?settings.resolution,
        "Starting export"
    );

    match do_export(&settings).await {
        Ok(job_id) => {
            info!(job_id = %job_id, "Export started successfully");
            Ok(job_id)
        }
        Err(e) => {
            error!(error = %e, "Export failed");
            Err(e)
        }
    }
}
```

---

## 14. Future Considerations

### 14.1 Potential Enhancements
- **GPU Acceleration**: Sử dụng NVENC/VideoToolbox cho encoding nhanh hơn
- **Cloud Sync**: Đồng bộ library qua cloud storage
- **Plugin System**: Cho phép custom filters/effects
- **Batch Watermark**: Thêm watermark cho batch export
- **Audio Normalization**: Tự động chuẩn hóa âm lượng

### 14.2 Scalability
- **Worker Threads**: Parallel export cho batch operations
- **Incremental Indexing**: Chỉ re-index files thay đổi
- **Database Sharding**: Nếu library > 10,000 items
