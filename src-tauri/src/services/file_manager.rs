use std::path::{Path, PathBuf};
use crate::error::{AppError, AppResult};

pub struct FileManager {
    app_data_dir: PathBuf,
}

impl FileManager {
    pub fn new() -> AppResult<Self> {
        let data_dir = dirs::data_dir()
            .ok_or_else(|| AppError::Path("Could not find data directory".to_string()))?;

        let app_data_dir = data_dir.join("quick-video-editor");
        std::fs::create_dir_all(&app_data_dir)?;

        Ok(Self { app_data_dir })
    }

    pub fn get_app_data_dir(&self) -> &Path {
        &self.app_data_dir
    }

    pub fn get_thumbnails_dir(&self) -> AppResult<PathBuf> {
        let dir = self.app_data_dir.join("thumbnails");
        std::fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    pub fn get_waveforms_dir(&self) -> AppResult<PathBuf> {
        let dir = self.app_data_dir.join("waveforms");
        std::fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    pub fn get_videos_dir(&self) -> AppResult<PathBuf> {
        let dir = self.app_data_dir.join("videos");
        std::fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    pub fn get_intros_dir(&self) -> AppResult<PathBuf> {
        let dir = self.app_data_dir.join("intros");
        std::fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    pub fn get_music_dir(&self) -> AppResult<PathBuf> {
        let dir = self.app_data_dir.join("music");
        std::fs::create_dir_all(&dir)?;
        Ok(dir)
    }

    pub fn validate_path(&self, path: &Path) -> AppResult<()> {
        if !path.exists() {
            return Err(AppError::FileNotFound(path.display().to_string()));
        }

        // Get canonical path to resolve symlinks and relative paths
        let canonical = path.canonicalize()?;

        // Allow access to common directories
        let allowed_prefixes = [
            dirs::home_dir(),
            dirs::document_dir(),
            dirs::download_dir(),
            dirs::audio_dir(),
            dirs::video_dir(),
            Some(self.app_data_dir.clone()),
        ];

        let is_allowed = allowed_prefixes
            .iter()
            .filter_map(|p| p.as_ref())
            .any(|prefix| canonical.starts_with(prefix));

        if !is_allowed {
            return Err(AppError::Path(format!(
                "Access to '{}' is not allowed",
                path.display()
            )));
        }

        Ok(())
    }

    pub fn copy_to_library(&self, source: &Path, dest_dir: &Path) -> AppResult<PathBuf> {
        self.validate_path(source)?;

        let file_name = source
            .file_name()
            .ok_or_else(|| AppError::Path("Invalid file name".to_string()))?;

        let dest_path = dest_dir.join(file_name);

        // If file already exists with same name, add a suffix
        let final_path = if dest_path.exists() {
            let stem = source
                .file_stem()
                .and_then(|s| s.to_str())
                .unwrap_or("file");
            let ext = source
                .extension()
                .and_then(|e| e.to_str())
                .unwrap_or("");

            let timestamp = chrono::Utc::now().timestamp_millis();
            dest_dir.join(format!("{}_{}.{}", stem, timestamp, ext))
        } else {
            dest_path
        };

        std::fs::copy(source, &final_path)?;
        Ok(final_path)
    }

    pub fn delete_file(&self, path: &Path) -> AppResult<()> {
        if path.exists() {
            std::fs::remove_file(path)?;
        }
        Ok(())
    }

    pub fn get_file_size(path: &Path) -> AppResult<u64> {
        let metadata = std::fs::metadata(path)?;
        Ok(metadata.len())
    }

    pub fn get_file_extension(path: &Path) -> Option<String> {
        path.extension()
            .and_then(|e| e.to_str())
            .map(|s| s.to_lowercase())
    }

    pub fn is_video_file(path: &Path) -> bool {
        matches!(
            Self::get_file_extension(path).as_deref(),
            Some("mp4") | Some("mov") | Some("avi") | Some("mkv") | Some("webm")
        )
    }

    pub fn is_audio_file(path: &Path) -> bool {
        matches!(
            Self::get_file_extension(path).as_deref(),
            Some("mp3") | Some("wav") | Some("flac") | Some("aac") | Some("ogg") | Some("m4a")
        )
    }

    pub fn is_intro_file(path: &Path) -> bool {
        matches!(
            Self::get_file_extension(path).as_deref(),
            Some("webm") | Some("mov")
        )
    }
}

impl Default for FileManager {
    fn default() -> Self {
        Self::new().expect("Failed to create FileManager")
    }
}
