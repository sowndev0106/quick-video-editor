use std::path::Path;
use serde::Serialize;
use tauri::command;

#[derive(Debug, Serialize)]
pub struct DiskSpaceInfo {
    pub path: String,
    pub total_bytes: u64,
    pub available_bytes: u64,
    pub used_bytes: u64,
    pub usage_percent: f64,
}

#[derive(Debug, Serialize)]
pub struct SystemInfo {
    pub os: String,
    pub arch: String,
    pub ffmpeg_available: bool,
}

/// Check available disk space at a given path
#[command]
pub async fn check_disk_space(path: String) -> Result<DiskSpaceInfo, String> {
    use std::process::Command;

    let path = Path::new(&path);
    let path_str = path.to_string_lossy().to_string();

    // Use df command on Unix, or WMIC on Windows
    #[cfg(target_family = "unix")]
    {
        let output = Command::new("df")
            .arg("-B1") // bytes
            .arg(&path_str)
            .output()
            .map_err(|e| format!("Failed to execute df: {}", e))?;

        if !output.status.success() {
            return Err("Failed to get disk space info".to_string());
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        let lines: Vec<&str> = stdout.lines().collect();

        if lines.len() < 2 {
            return Err("Unexpected df output".to_string());
        }

        let parts: Vec<&str> = lines[1].split_whitespace().collect();
        if parts.len() < 4 {
            return Err("Unexpected df output format".to_string());
        }

        let total_bytes: u64 = parts[1].parse().unwrap_or(0);
        let used_bytes: u64 = parts[2].parse().unwrap_or(0);
        let available_bytes: u64 = parts[3].parse().unwrap_or(0);
        let usage_percent = if total_bytes > 0 {
            (used_bytes as f64 / total_bytes as f64) * 100.0
        } else {
            0.0
        };

        Ok(DiskSpaceInfo {
            path: path_str,
            total_bytes,
            available_bytes,
            used_bytes,
            usage_percent,
        })
    }

    #[cfg(target_family = "windows")]
    {
        use std::ffi::OsStr;
        use std::os::windows::ffi::OsStrExt;

        // Get the drive letter from the path
        let drive = path.components().next()
            .map(|c| c.as_os_str().to_string_lossy().to_string())
            .unwrap_or_else(|| "C:".to_string());

        let output = Command::new("wmic")
            .args(["logicaldisk", "where", &format!("DeviceID='{}'", drive), "get", "Size,FreeSpace"])
            .output()
            .map_err(|e| format!("Failed to execute wmic: {}", e))?;

        if !output.status.success() {
            return Err("Failed to get disk space info".to_string());
        }

        let stdout = String::from_utf8_lossy(&output.stdout);
        let lines: Vec<&str> = stdout.lines().filter(|l| !l.trim().is_empty()).collect();

        if lines.len() < 2 {
            return Err("Unexpected wmic output".to_string());
        }

        let parts: Vec<&str> = lines[1].split_whitespace().collect();
        if parts.len() < 2 {
            return Err("Unexpected wmic output format".to_string());
        }

        let available_bytes: u64 = parts[0].parse().unwrap_or(0);
        let total_bytes: u64 = parts[1].parse().unwrap_or(0);
        let used_bytes = total_bytes.saturating_sub(available_bytes);
        let usage_percent = if total_bytes > 0 {
            (used_bytes as f64 / total_bytes as f64) * 100.0
        } else {
            0.0
        };

        Ok(DiskSpaceInfo {
            path: path_str,
            total_bytes,
            available_bytes,
            used_bytes,
            usage_percent,
        })
    }
}

/// Check if there's enough disk space for export
#[command]
pub async fn check_export_space(output_path: String, estimated_size: u64) -> Result<bool, String> {
    let disk_info = check_disk_space(output_path).await?;

    // Add 10% buffer for safety
    let required_space = (estimated_size as f64 * 1.1) as u64;

    Ok(disk_info.available_bytes >= required_space)
}

/// Get system info
#[command]
pub async fn get_system_info() -> Result<SystemInfo, String> {
    use std::process::Command;

    // Check if FFmpeg is available
    let ffmpeg_available = Command::new("ffmpeg")
        .arg("-version")
        .output()
        .map(|o| o.status.success())
        .unwrap_or(false);

    Ok(SystemInfo {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        ffmpeg_available,
    })
}

/// Open a path in the system file explorer
#[command]
pub async fn open_in_explorer(path: String) -> Result<(), String> {
    use std::process::Command;

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open explorer: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        Command::new("xdg-open")
            .arg(&path)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {}", e))?;
    }

    Ok(())
}

/// Reveal a file in the system file explorer
#[command]
pub async fn reveal_in_explorer(path: String) -> Result<(), String> {
    use std::process::Command;

    let file_path = Path::new(&path);
    let parent = file_path.parent()
        .map(|p| p.to_string_lossy().to_string())
        .unwrap_or_else(|| path.clone());

    #[cfg(target_os = "windows")]
    {
        Command::new("explorer")
            .args(["/select,", &path])
            .spawn()
            .map_err(|e| format!("Failed to open explorer: {}", e))?;
    }

    #[cfg(target_os = "macos")]
    {
        Command::new("open")
            .args(["-R", &path])
            .spawn()
            .map_err(|e| format!("Failed to open Finder: {}", e))?;
    }

    #[cfg(target_os = "linux")]
    {
        // On Linux, just open the parent directory
        Command::new("xdg-open")
            .arg(&parent)
            .spawn()
            .map_err(|e| format!("Failed to open file manager: {}", e))?;
    }

    Ok(())
}
