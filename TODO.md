# Quick Video Editor - Development TODO Checklist

## Overview

Checklist theo dõi tiến độ phát triển dự án Quick Video Editor.

**Legend:**

- [ ] Chưa bắt đầu
- [x] Hoàn thành
- [~] Đang thực hiện

---

## Phase 1: Project Setup & Infrastructure

### 1.1 Khởi tạo Project

- [x] Tạo Tauri project với React + TypeScript template
- [x] Cấu hình Vite cho React
- [x] Cài đặt và cấu hình TailwindCSS
- [x] Setup ESLint + Prettier
- [x] Cấu hình TypeScript strict mode
- [x] Tạo cấu trúc thư mục theo TECHNICAL_SPEC.md

### 1.2 Dependencies Frontend

- [x] Cài đặt Zustand (state management)
- [x] Cài đặt React Query (server state)
- [x] Cài đặt @tanstack/react-virtual (virtual scrolling)
- [x] Cài đặt react-dropzone (drag & drop upload)
- [ ] Cài đặt wavesurfer.js (waveform visualization)
- [x] Cài đặt react-hot-toast (notifications)
- [x] Cài đặt lucide-react (icons)
- [x] Cài đặt clsx + tailwind-merge (className utils)

### 1.3 Dependencies Backend (Rust)

- [x] Thêm rusqlite (SQLite database)
- [x] Thêm tokio (async runtime)
- [x] Thêm serde + serde_json (serialization)
- [x] Thêm uuid (ID generation)
- [x] Thêm thiserror (error handling)
- [x] Thêm tracing (logging)
- [x] Thêm rayon (parallel processing)
- [x] Thêm dirs (system directories)

### 1.4 FFmpeg Setup

- [ ] Download FFmpeg binaries cho Windows
- [ ] Download FFmpeg binaries cho macOS
- [ ] Download FFmpeg binaries cho Linux
- [ ] Cấu hình build.rs để bundle FFmpeg
- [x] Test FFmpeg execution từ Rust (sử dụng system FFmpeg)

### 1.5 Database Setup

- [x] Tạo migration file 001_initial.sql
- [x] Implement database initialization
- [x] Implement migration runner
- [ ] Test database connection

---

## Phase 2: Core Backend Services (Rust)

### 2.1 File Manager Service

- [x] Implement validate_path() - kiểm tra đường dẫn hợp lệ
- [x] Implement copy_to_library() - copy file vào thư mục app
- [x] Implement delete_from_library() - xóa file
- [x] Implement get_app_data_dir() - lấy thư mục data
- [x] Implement get_thumbnails_dir() - thư mục thumbnails
- [x] Implement get_waveforms_dir() - thư mục waveforms

### 2.2 FFmpeg Service

- [x] Implement probe() - đọc thông tin media
- [x] Implement generate_thumbnail() - tạo thumbnail từ video
- [x] Implement generate_waveform() - tạo waveform data từ audio
- [x] Implement check_alpha_channel() - kiểm tra video có transparency
- [x] Implement get_video_duration() - lấy duration
- [x] Implement get_audio_duration() - lấy duration audio

### 2.3 Media Analyzer Service

- [x] Implement analyze_video() - phân tích video (resolution, fps, codec)
- [x] Implement analyze_audio() - phân tích audio (bitrate, sample rate)
- [x] Implement extract_metadata() - đọc ID3 tags từ audio
- [x] Implement calculate_aspect_ratio() - tính aspect ratio

### 2.4 Export Service

- [x] Implement build_filter_complex() - tạo FFmpeg filter
- [x] Implement export_video() - export single video
- [x] Implement export_with_progress() - export với progress callback
- [x] Implement cancel_export() - hủy export đang chạy
- [x] Implement estimate_output_size() - ước tính file size
- [x] Implement AspectRatioHandling (Crop, Letterbox, BlurBackground)

### 2.5 Database Repositories

#### Video Repository

- [x] Implement insert_video()
- [x] Implement get_video_by_id()
- [x] Implement get_all_videos()
- [x] Implement delete_video()
- [x] Implement update_video()

#### Intro Repository

- [x] Implement insert_intro()
- [x] Implement get_intro_by_id()
- [x] Implement get_all_intros()
- [x] Implement delete_intro()

#### Music Repository

- [x] Implement insert_music()
- [x] Implement insert_music_batch()
- [x] Implement get_music_by_id()
- [x] Implement get_all_music() với pagination
- [x] Implement search_music() với filters
- [x] Implement get_random_music()
- [x] Implement delete_music()
- [x] Implement delete_music_batch()

#### Category Repository

- [x] Implement insert_category()
- [x] Implement get_category_by_id()
- [x] Implement get_all_categories()
- [x] Implement get_categories_with_count()
- [x] Implement update_category()
- [x] Implement delete_category()
- [x] Implement assign_categories_to_music()
- [x] Implement remove_categories_from_music()
- [x] Implement get_music_categories()

#### Project Repository

- [x] Implement insert_project()
- [x] Implement get_project_by_id()
- [x] Implement get_all_projects()
- [x] Implement update_project()
- [x] Implement delete_project()
- [x] Implement save_project_playlist()
- [x] Implement get_project_playlist()

---

## Phase 3: Tauri Commands (API Layer)

### 3.1 Video Commands

- [x] Implement command: import_video
- [x] Implement command: get_all_videos
- [x] Implement command: get_video
- [x] Implement command: delete_video
- [x] Implement command: generate_video_thumbnail

### 3.2 Intro Commands

- [x] Implement command: import_intro
- [x] Implement command: get_all_intros
- [x] Implement command: get_intro
- [x] Implement command: delete_intro
- [x] Implement command: check_intro_transparency

### 3.3 Music Commands

- [x] Implement command: import_music
- [x] Implement command: import_music_folder
- [x] Implement command: get_all_music (với pagination & filters)
- [x] Implement command: get_music
- [x] Implement command: delete_music
- [x] Implement command: delete_music_batch
- [x] Implement command: get_random_music
- [x] Implement command: generate_waveform

### 3.4 Category Commands

- [x] Implement command: create_category
- [x] Implement command: update_category
- [x] Implement command: delete_category
- [x] Implement command: get_all_categories
- [x] Implement command: assign_categories
- [x] Implement command: remove_categories
- [x] Implement command: get_music_categories

### 3.5 Export Commands

- [x] Implement command: start_export
- [x] Implement command: cancel_export
- [x] Implement command: get_export_progress (uses Tauri events)
- [x] Implement command: batch_export
- [x] Implement command: estimate_output_size

### 3.6 Project Commands

- [x] Implement command: create_project
- [x] Implement command: save_project (update_project)
- [x] Implement command: load_project (get_project)
- [x] Implement command: get_all_projects
- [x] Implement command: delete_project
- [x] Implement command: save_project_playlist
- [x] Implement command: get_project_playlist
- [x] Implement command: add_to_project_playlist
- [x] Implement command: remove_from_project_playlist
- [x] Implement command: reorder_project_playlist

### 3.7 File Dialog Commands (using Tauri plugins)

- [x] Implement command: open_file_dialog (video) - via tauri-plugin-dialog
- [x] Implement command: open_file_dialog (audio) - via tauri-plugin-dialog
- [x] Implement command: open_folder_dialog - via tauri-plugin-dialog
- [x] Implement command: save_file_dialog - via tauri-plugin-dialog

### 3.8 System Commands

- [x] Implement command: check_disk_space
- [x] Implement command: check_export_space
- [x] Implement command: get_system_info
- [x] Implement command: open_in_explorer
- [x] Implement command: reveal_in_explorer

---

## Phase 4: Frontend - UI Components

### 4.1 Layout Components

- [x] AppLayout - main layout với sidebar
- [x] TabNavigation - Video/Intro/Music/Export tabs
- [x] Sidebar - selected songs panel
- [x] StatusBar - bottom status bar

### 4.2 Common UI Components

- [x] Button - primary, secondary, ghost variants
- [x] Modal - base modal component
- [x] Dropdown - select dropdown
- [x] ProgressBar - progress indicator (linear & circular)
- [x] Toast - notification toasts (react-hot-toast)
- [x] Spinner - loading spinner with overlay variant
- [x] Checkbox - checkbox input with label
- [x] Input - text input and textarea
- [x] Slider - range slider (single & dual)
- [x] Tooltip - hover tooltips
- [x] ContextMenu - right-click context menu
- [x] Skeleton - loading skeleton components

### 4.3 Gallery Components

- [x] GalleryGrid - grid layout cho gallery
- [x] GalleryList - list layout cho gallery
- [x] GalleryItem - base item component
- [x] VideoGalleryItem - video item với thumbnail
- [x] IntroGalleryItem - intro item với transparency preview
- [x] MusicGalleryItem - music item với waveform
- [x] EmptyState - empty gallery state
- [x] UploadDropzone - drag & drop upload area (với presets cho Video/Intro/Audio)

### 4.4 Video Gallery Page

- [x] VideoGallery container
- [x] Video upload functionality
- [x] Video thumbnail display
- [x] Video preview modal
- [x] Video delete confirmation
- [x] Video info display (duration, resolution, size)

### 4.5 Intro Gallery Page

- [x] IntroGallery container
- [x] Intro upload functionality
- [x] Intro preview với checkered background
- [x] Transparency warning indicator
- [x] Intro delete confirmation

### 4.6 Music Gallery Page

- [x] MusicGallery container
- [x] Music upload (single & batch)
- [x] Music folder upload
- [x] Search box
- [x] Sort dropdown (title, artist, duration, date)
- [x] View toggle (Grid/List)
- [x] Virtual scrolling cho 1000+ items
- [x] Music item selection (checkbox)
- [x] Multi-select functionality (Shift+click, Ctrl+click)
- [x] Context menu (right-click)

### 4.7 Category Components

- [x] CategoryChip - category tag display
- [x] CategoryFilter - filter by categories
- [x] CategoryFilterMode - AND/OR toggle
- [x] CategoryManager modal
- [x] CategoryCreateForm
- [x] CategoryEditForm
- [x] CategoryColorPicker
- [x] CategoryAssignDialog
- [x] BulkCategoryAssign

### 4.8 Player Components

- [x] AudioPlayer - full audio player
- [x] MiniPlayer - bottom mini player (combined with AudioPlayer)
- [x] WaveformVisualizer - audio waveform
- [x] PlayButton - play/pause button
- [x] SeekBar - audio seek bar
- [x] VolumeControl - volume slider
- [x] VideoPlayer - video preview player
- [x] VideoControls - play, pause, seek

### 4.9 Selection Components

- [x] SelectedSongsList - sidebar list
- [x] SelectedSongItem - draggable item
- [x] SelectionCounter - số bài đã chọn
- [x] TotalDuration - tổng thời lượng
- [x] RandomPicker - random selection UI
- [x] RandomCountInput
- [x] RandomButton
- [x] ReRandomButton
- [x] ClearSelectionButton

### 4.10 Export Components

- [x] ExportSettings panel
- [x] ResolutionSelector
- [x] BitrateSelector
- [x] FPSSelector
- [x] AspectRatioHandling selector
- [x] IntroPositionSelector (Start/AtTime/End)
- [x] OutputPathSelector
- [x] FileSizeEstimate display
- [x] ExportButton
- [x] ExportProgress modal
- [x] ExportProgressBar
- [x] ExportETADisplay
- [x] ExportCancelButton
- [x] BatchExportQueue
- [x] BatchExportItem
- [x] ExportCompleteNotification

---

## Phase 5: Frontend - State Management

### 5.1 Zustand Stores

- [x] videoStore - videos state
- [x] introStore - intros state (combined with videoStore)
- [x] musicStore - music library state
- [x] categoryStore - categories state
- [x] selectionStore - selected songs state
- [x] playerStore - audio player state (audioPlayerStore)
- [x] exportStore - export settings & progress
- [x] settingsStore - app settings (with localStorage persistence)
- [x] uiStore - UI state (modals, tabs)

### 5.2 Custom Hooks (implemented inline in stores)

- [x] useVideos - video CRUD operations (via useVideoStore)
- [x] useIntros - intro CRUD operations (via useVideoStore)
- [x] useMusic - music library operations (via useMusicStore)
- [x] useMusicFilters - filter & search (via useMusicStore)
- [x] useCategories - category operations (via useCategoryStore)
- [x] useSelection - song selection (via useSelectionStore)
- [x] useRandomSelection - random picker (via useSelectionStore)
- [x] useAudioPlayer - audio playback (via useAudioPlayerStore)
- [x] useExport - export operations (via useExportStore)
- [x] useExportProgress - progress tracking (via useExportStore)
- [x] useFileDialog - native file dialogs (via fileService)
- [x] useVirtualScroll - virtual scrolling (via @tanstack/react-virtual)
- [x] useDragAndDrop - drag & drop reorder (via react-beautiful-dnd)

---

## Phase 6: Frontend - Services & Utils

### 6.1 Tauri Services

- [x] videoService - video API calls
- [x] introService - intro API calls (combined with videoService)
- [x] musicService - music API calls
- [x] categoryService - category API calls
- [x] exportService - export API calls
- [x] projectService - project API calls
- [x] fileService - file dialog calls
- [x] systemService - disk space, system info, explorer integration

### 6.2 Utility Functions

- [x] formatDuration() - format ms to mm:ss
- [x] formatFileSize() - format bytes to KB/MB/GB
- [x] formatDate() - format date strings
- [x] generateId() - generate unique IDs
- [x] debounce() - debounce function
- [x] throttle() - throttle function
- [x] classNames() - merge class names (cn)
- [x] validateAudioFile() - validate audio format
- [x] validateVideoFile() - validate video format

### 6.3 Type Definitions

- [x] Video type
- [x] Intro type
- [x] MusicTrack type
- [x] Category type
- [x] CategoryWithCount type
- [x] Project type
- [x] ExportSettings type
- [x] ExportProgress type
- [x] Resolution enum
- [x] AspectRatioHandling enum
- [x] PaginatedResult type
- [x] FilterOptions type

---

## Phase 7: Integration & Features

### 7.1 Video Import Flow

- [x] Click upload hoặc drag & drop
- [x] Validate file format
- [x] Copy to app library
- [x] Analyze video (resolution, duration, fps)
- [x] Generate thumbnail
- [x] Save to database
- [x] Update UI gallery

### 7.2 Intro Import Flow

- [x] Click upload hoặc drag & drop
- [x] Validate file format
- [x] Check alpha channel / transparency
- [x] Copy to app library
- [x] Generate thumbnail với checkered background
- [x] Save to database
- [x] Show warning nếu không có transparency

### 7.3 Music Import Flow

- [x] Click upload, drag & drop, hoặc chọn folder
- [x] Batch validate files
- [x] Extract metadata (ID3 tags)
- [x] Copy to app library
- [x] Generate waveform data
- [x] Optional: assign categories
- [x] Save to database (batch insert)
- [x] Update UI với progress

### 7.4 Music Selection Flow

- [x] Click để toggle selection
- [x] Shift+click để select range
- [x] Ctrl+click để multi-select
- [x] Update sidebar list
- [x] Calculate total duration
- [x] Enable/disable export button

### 7.5 Random Selection Flow

- [x] Input số lượng bài
- [x] Click Random button
- [x] Filter theo category (nếu có)
- [x] Exclude đã selected
- [x] Add to selection
- [x] Click Re-random để chọn lại

### 7.6 Category Management Flow

- [x] Open Category Manager modal
- [x] Create new category với name & color
- [x] Edit existing category
- [x] Delete category (confirm)
- [x] View songs count per category

### 7.7 Category Assignment Flow

- [x] Select music item(s)
- [x] Open Assign Categories dialog
- [x] Toggle categories on/off
- [x] Create new category inline
- [x] Save assignments
- [x] Update UI tags

### 7.8 Export Flow

- [x] Select video + intro + songs
- [x] Configure export settings
- [x] Estimate file size
- [x] Click Export
- [x] Show progress modal
- [x] FFmpeg processing với progress
- [x] Handle cancel
- [x] Show completion notification
- [x] Option: open output folder

### 7.9 Batch Export Flow

- [x] Configure base settings
- [x] Select multiple song sets
- [x] Add to export queue
- [x] Process queue sequentially
- [x] Show overall + individual progress
- [x] Handle failures gracefully
- [x] Summary khi hoàn thành

---

---

## Phase 9: Polish & Optimization

### 9.1 Performance

- [x] Implement lazy loading thumbnails (LazyImage, LazyThumbnail components)
- [x] Implement virtual scrolling (1000+ items)
- [ ] Optimize database queries với indexes
- [ ] Implement LRU cache cho thumbnails
- [ ] Implement LRU cache cho waveforms
- [ ] Parallel processing for batch imports
- [ ] Background thread cho FFmpeg

### 9.2 UX Improvements

- [x] Keyboard shortcuts
  - [x] Space: play/pause
  - [x] Ctrl+A: select all
  - [x] Delete: remove selected
  - [ ] Ctrl+Z: undo
  - [x] Escape: close modal
- [x] Drag & drop reorder selected songs
- [x] Double-click to preview
- [x] Right-click context menu
- [x] Loading skeletons
- [x] Empty states với helpful messages
- [x] Error states với retry options (ErrorBoundary, ErrorState components)

### 9.3 Error Handling

- [ ] Graceful FFmpeg errors
- [ ] File not found handling
- [ ] Invalid format handling
- [x] Disk space check before export (systemService)
- [ ] Network error handling (if applicable)
- [ ] Crash recovery / auto-save

### 9.4 Accessibility

- [x] Keyboard navigation (useKeyboardShortcuts, useRovingTabIndex)
- [x] Focus management (useFocusTrap hook)
- [x] ARIA labels (added to ErrorState, EmptyState components)
- [ ] Screen reader support
- [ ] Color contrast compliance

---

## Phase 10: Build & Distribution

### 10.1 Build Configuration

- [x] Configure tauri.conf.json (window size, CSP, bundle settings)
- [x] Set app metadata (name, version, identifier)
- [ ] Configure app icons
- [ ] Configure bundle resources (FFmpeg)
- [x] Configure CSP (Content Security Policy)

### 10.2 Platform Builds

- [ ] Build Windows installer (MSI)
- [ ] Build macOS app (DMG)
- [ ] Build Linux packages (DEB, RPM, AppImage)
- [ ] Test installation on each platform
- [ ] Test FFmpeg bundling

### 10.3 Code Signing

- [ ] Windows code signing
- [ ] macOS notarization
- [ ] Linux signing (if applicable)

### 10.4 Auto-Update

- [ ] Configure Tauri updater
- [ ] Setup update server / GitHub releases
- [ ] Test update flow

---

## Phase 11: Documentation

### 11.1 User Documentation

- [ ] Getting Started guide
- [ ] Feature overview
- [ ] Keyboard shortcuts reference
- [ ] Troubleshooting FAQ
- [ ] Video tutorials (optional)

### 11.2 Developer Documentation

- [ ] README.md với setup instructions
- [ ] Architecture overview
- [ ] API documentation
- [ ] Contributing guide
- [ ] Code style guide

---

## Milestones Summary

| Milestone | Description                 | Status |
| --------- | --------------------------- | ------ |
| M1        | Project setup hoàn chỉnh    | [x]    |
| M2        | Backend services hoàn chỉnh | [x]    |
| M3        | Tauri commands hoàn chỉnh   | [x]    |
| M4        | UI components hoàn chỉnh    | [x]    |
| M5        | State management hoàn chỉnh | [x]    |
| M6        | Full integration            | [x]    |
| M7        | Testing complete            | [ ]    |
| M8        | Polish & optimization       | [~]    |
| M9        | Build & distribution ready  | [ ]    |
| M10       | Documentation complete      | [ ]    |

---

## Notes

### Blockers

- FFmpeg cần được cài đặt trên hệ thống (hoặc bundle)

### Decisions Made

- Sử dụng Zustand thay vì Redux cho state management (đơn giản hơn)
- Sử dụng immer middleware cho immutable updates trong musicStore
- videoStore và introStore được gộp chung
- Sử dụng symphonia crate để đọc ID3 tags từ audio files
- Export progress sử dụng Tauri events thay vì polling

### Technical Debt

- (None - Video Player preview components implemented)

### Recently Completed (2025-12-20)

- Project Repository với full CRUD và playlist operations
- Project Commands (create, get, update, delete, playlist operations)
- Frontend projectService
- AudioPlayer với waveform visualization và controls
- Virtual scrolling cho MusicGallery (VirtualizedList, VirtualizedGrid)
- batch_export command với progress tracking và cancellation support
- Form components (Checkbox, Input, Slider)
- Sort dropdown for MusicGallery
- Multi-select with Shift+click and Ctrl+click
- CategoryAssignDialog for bulk category assignment
- IntroPositionSelector (Start/AtTime/End)
- BatchExportQueue component with progress tracking
- Drag & drop reorder for sidebar selection
- Keyboard shortcuts (Space, Ctrl+A, Delete, Escape)
- exportService frontend service
- fileService for file dialogs (open/save dialogs for video, audio, folder)
- Tooltip component with positioning and portal
- StatusBar component (shows library stats, now playing, selection info)
- ReRandomButton (re-randomize with same count)
- ContextMenu component (right-click menu for music items)
- VideoPlayer component with full controls (play/pause, seek, volume, fullscreen)
- VideoPreviewModal for previewing videos and intros
- exportStore for export settings and progress management
- Skeleton loading components (MusicItemSkeleton, VideoItemSkeleton, GallerySkeleton)
- Double-click to preview for videos and intros
- settingsStore with localStorage persistence (theme, export defaults, UI preferences)
- Phase 7 integration flows completed (all import, selection, export flows working)
- ErrorBoundary and ErrorState components for error handling
- LazyImage and LazyThumbnail components for lazy loading
- useFocusTrap and useRovingTabIndex hooks for accessibility
- System commands (check_disk_space, check_export_space, get_system_info, open_in_explorer, reveal_in_explorer)
- systemService frontend service for disk space and explorer integration
- Updated tauri.conf.json with proper window settings, CSP, and bundle configuration

### Previously Completed (2025-12-19)

- Export Service với build_filter_complex, export_video, progress tracking
- Export Commands (start_export, cancel_export, estimate_output_size)
- VideoGallery và IntroGallery UI components
- ExportPanel với settings và progress modal
- Selection store với totalDuration tracking

---

_Last updated: 2025-12-20_
