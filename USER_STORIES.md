# Quick Video Editor - User Stories & Product Specification

## Tổng quan dự án

**Quick Video Editor** là ứng dụng desktop cho phép người dùng tạo video YouTube (16:9) tự động bằng cách ghép nhạc vào video loop với intro animation. Ứng dụng được xây dựng với Rust (Tauri) + React để đảm bảo hiệu suất cao và trải nghiệm người dùng mượt mà.

### Mục tiêu chính
- Tạo video YouTube định dạng **16:9** (landscape)
- Ghép nhạc tự động vào video loop ~10s
- Overlay intro animation (transparent) lên video
- **Một video output có thể chứa tới 100 bài nhạc** (playlist dài)
- Batch export nhiều video với playlist khác nhau

---

## Personas

### 1. YouTuber - Minh (25 tuổi)
- Tạo video YouTube music/lofi hàng ngày
- Cần công cụ nhanh để ghép nhạc vào video loop 16:9
- Có thư viện 500+ bài nhạc
- Muốn xuất nhiều video cùng lúc với nhạc khác nhau

### 2. Video Editor Freelancer - Lan (30 tuổi)
- Làm video cho nhiều khách hàng
- Cần chất lượng output cao (4K)
- Quản lý nhiều project khác nhau
- Cần preview nhanh trước khi export

---

## Epic 1: Quản lý Video Input

### US-1.1: Upload Video Chính
**As a** content creator
**I want to** upload video chính từ máy tính
**So that** tôi có thể sử dụng làm nền cho video loop

**Acceptance Criteria:**
- [ ] Có gallery hiển thị các video đã upload
- [ ] Hỗ trợ drag & drop file video
- [ ] Hỗ trợ các định dạng: MP4, MOV, AVI, MKV, WebM
- [ ] Hiển thị thumbnail preview cho mỗi video
- [ ] Hiển thị thông tin: duration, resolution, file size
- [ ] Có thể xóa video khỏi gallery
- [ ] Video được lưu local để sử dụng lại

### US-1.2: Upload Video Intro
**As a** content creator
**I want to** upload video intro với nền trong suốt
**So that** intro sẽ hiển thị overlay lên video chính

**Acceptance Criteria:**
- [ ] Gallery riêng cho video intro
- [ ] Hỗ trợ định dạng có alpha channel: WebM, MOV (ProRes 4444)
- [ ] Preview intro với nền checkered (hiển thị transparency)
- [ ] Hiển thị duration của intro
- [ ] Cảnh báo nếu video không có transparency

### US-1.3: Preview Video Input
**As a** user
**I want to** xem preview video trước khi sử dụng
**So that** tôi chắc chắn đã chọn đúng video

**Acceptance Criteria:**
- [ ] Click vào thumbnail để mở video player
- [ ] Có các control: play/pause, seek, volume
- [ ] Hiển thị timeline với current position
- [ ] Có thể đóng preview bằng ESC hoặc click outside

---

## Epic 2: Quản lý Thư viện Nhạc

### US-2.1: Upload Nhạc
**As a** content creator
**I want to** upload nhiều file nhạc cùng lúc
**So that** tôi có thể xây dựng thư viện nhạc nhanh chóng

**Acceptance Criteria:**
- [ ] Hỗ trợ upload multiple files (batch upload)
- [ ] Hỗ trợ định dạng: MP3, WAV, FLAC, AAC, OGG
- [ ] Progress bar cho quá trình upload
- [ ] Tự động đọc metadata: title, artist, duration
- [ ] Có thể upload folder chứa nhạc
- [ ] Hỗ trợ tối thiểu 1000 bài nhạc
- [ ] **Gán category cho bài nhạc khi upload** (optional)

### US-2.2: Quản lý Category Nhạc
**As a** content creator
**I want to** tạo và quản lý các category cho nhạc
**So that** tôi có thể tổ chức thư viện nhạc theo thể loại/mood

**Acceptance Criteria:**
- [ ] Tạo category mới với tên và màu sắc (color tag)
- [ ] Sửa tên/màu category
- [ ] Xóa category (nhạc trong category không bị xóa)
- [ ] Hiển thị danh sách tất cả categories
- [ ] Hiển thị số lượng bài trong mỗi category
- [ ] Một bài nhạc có thể thuộc **nhiều categories** (many-to-many)
- [ ] Gợi ý categories phổ biến: Lofi, Chill, Energetic, Sad, Happy, Epic, Ambient...

### US-2.3: Gán Category cho Nhạc
**As a** user
**I want to** gán/bỏ category cho các bài nhạc
**So that** tôi có thể phân loại nhạc theo ý muốn

**Acceptance Criteria:**
- [ ] Gán category khi upload nhạc (multi-select dropdown)
- [ ] Sửa category của bài nhạc đã có trong library
- [ ] Bulk assign: chọn nhiều bài → gán cùng category
- [ ] Hiển thị category tags trên mỗi bài nhạc trong gallery
- [ ] Quick add category từ context menu (right-click)

### US-2.4: Hiển thị Gallery Nhạc
**As a** user
**I want to** xem thư viện nhạc dạng grid/list
**So that** tôi có thể dễ dàng tìm và chọn bài

**Acceptance Criteria:**
- [ ] Toggle giữa Grid view và List view
- [ ] Hiển thị: thumbnail/waveform, title, artist, duration, **category tags**
- [ ] Pagination hoặc virtual scroll cho 1000+ items
- [ ] Search box để tìm theo tên/artist
- [ ] Sort theo: name, duration, date added
- [ ] **Filter theo category** (single hoặc multiple categories)
- [ ] Filter theo: duration range, recently used
- [ ] Filter logic: AND/OR cho multiple categories

### US-2.5: Nghe thử Nhạc
**As a** user
**I want to** nghe thử bài nhạc trong gallery
**So that** tôi có thể chọn bài phù hợp

**Acceptance Criteria:**
- [ ] Hover vào item hiển thị nút play
- [ ] Click play để nghe preview (30s hoặc full)
- [ ] Waveform visualization khi đang phát
- [ ] Chỉ một bài phát tại một thời điểm
- [ ] Mini player cố định ở bottom khi đang nghe
- [ ] Có thể seek trong bài đang nghe

### US-2.6: Xóa Nhạc
**As a** user
**I want to** xóa nhạc khỏi thư viện
**So that** tôi có thể quản lý thư viện gọn gàng

**Acceptance Criteria:**
- [ ] Nút xóa trên mỗi item
- [ ] Xác nhận trước khi xóa
- [ ] Hỗ trợ multi-select để xóa nhiều bài
- [ ] Không xóa file gốc, chỉ xóa khỏi library

---

## Epic 3: Chọn Nhạc cho Video

### US-3.1: Chọn Nhạc Thủ Công
**As a** content creator
**I want to** chọn từng bài nhạc cụ thể
**So that** tôi có toàn quyền kiểm soát playlist

**Acceptance Criteria:**
- [ ] Click để select/deselect bài nhạc
- [ ] Visual indicator cho bài đã chọn (checkbox, highlight)
- [ ] Counter hiển thị số bài đã chọn
- [ ] Sidebar hiển thị danh sách bài đã chọn
- [ ] Có thể reorder bài đã chọn bằng drag & drop
- [ ] Có thể bỏ chọn từ sidebar

### US-3.2: Chọn Nhạc Random
**As a** content creator
**I want to** random N bài nhạc từ thư viện
**So that** tôi tiết kiệm thời gian chọn

**Acceptance Criteria:**
- [ ] Input số lượng bài muốn random (N)
- [ ] Nút "Random" để chọn N bài ngẫu nhiên
- [ ] Nút "Random lại" để chọn N bài khác
- [ ] Option: random từ toàn bộ hoặc từ filtered results
- [ ] Hiển thị kết quả random ở sidebar
- [ ] Có thể edit kết quả random (bỏ bài, thêm bài)

### US-3.3: Mixed Mode
**As a** power user
**I want to** kết hợp chọn thủ công và random
**So that** tôi có flexibility trong việc tạo playlist

**Acceptance Criteria:**
- [ ] Có thể chọn một số bài cố định + random thêm
- [ ] Lock bài đã chọn thủ công khi random lại
- [ ] Clear all để reset selection

---

## Epic 4: Cấu hình Video Output

### US-4.1: Cài đặt Video Loop
**As a** user
**I want to** cấu hình cách video loop
**So that** video output match với độ dài nhạc

**Acceptance Criteria:**
- [ ] Option 1: Loop video theo độ dài nhạc (auto)
- [ ] Option 2: Set số lần loop cố định
- [ ] Preview estimated duration
- [ ] Xử lý smooth transition khi loop (crossfade option)

### US-4.2: Cài đặt Intro
**As a** user
**I want to** cấu hình cách intro hiển thị
**So that** intro xuất hiện đúng như mong muốn

**Acceptance Criteria:**
- [ ] Chọn thời điểm intro xuất hiện (start, custom time)
- [ ] Intro chỉ hiển thị 1 lần
- [ ] Option: fade in/out cho intro
- [ ] Preview intro overlay lên video

### US-4.3: Cài đặt Chất lượng Export
**As a** user
**I want to** chọn chất lượng video xuất ra
**So that** tôi có file phù hợp với mục đích sử dụng

**Acceptance Criteria:**
- [ ] **Aspect ratio cố định 16:9** (YouTube standard)
- [ ] Preset qualities cho YouTube:
  - 480p (854x480)
  - 720p HD (1280x720)
  - 1080p Full HD (1920x1080) - **Recommended**
  - 1440p 2K (2560x1440)
  - 4K UHD (3840x2160)
- [ ] Bitrate selection: Low, Medium, High, Custom
- [ ] Format: MP4 (H.264) - tối ưu cho YouTube upload
- [ ] Estimated file size preview
- [ ] FPS selection: 24, 30, 60
- [ ] Auto-scale/crop video input để fit 16:9

---

## Epic 5: Preview & Export

### US-5.1: Preview Video
**As a** user
**I want to** xem preview video trước khi export
**So that** tôi có thể kiểm tra kết quả

**Acceptance Criteria:**
- [ ] Preview player với đầy đủ controls
- [ ] Preview ở resolution thấp để load nhanh
- [ ] Hiển thị timeline với markers: intro position, loop points
- [ ] Seek đến bất kỳ vị trí nào
- [ ] Toggle audio on/off

### US-5.2: Export Single Video
**As a** user
**I want to** export video với 1 bài nhạc
**So that** tôi có file video hoàn chỉnh

**Acceptance Criteria:**
- [ ] Chọn output folder
- [ ] Đặt tên file output
- [ ] Progress bar với percentage và ETA
- [ ] Cancel option khi đang export
- [ ] Notification khi hoàn thành
- [ ] Option mở folder chứa file sau khi export

### US-5.3: Batch Export
**As a** power user
**I want to** export nhiều video (mỗi video 1 bài nhạc)
**So that** tôi tạo được nhiều video variants nhanh chóng

**Acceptance Criteria:**
- [ ] Chọn N bài nhạc = tạo N video output
- [ ] Mỗi video có cùng video nền + intro
- [ ] Auto naming: `{video_name}_{song_name}.mp4`
- [ ] Queue hiển thị tất cả jobs
- [ ] Overall progress + individual progress
- [ ] Có thể pause/resume queue
- [ ] Skip failed items và continue

---

## Epic 6: Quản lý Project

### US-6.1: Lưu Project
**As a** user
**I want to** lưu project để tiếp tục sau
**So that** tôi không mất công setup lại

**Acceptance Criteria:**
- [ ] Save project với tất cả settings
- [ ] Save selected songs, video, intro references
- [ ] Auto-save draft
- [ ] Project file format: `.qve` (JSON-based)

### US-6.2: Load Project
**As a** user
**I want to** mở project đã lưu
**So that** tôi tiếp tục công việc

**Acceptance Criteria:**
- [ ] Recent projects list
- [ ] Open project từ file
- [ ] Validate referenced files exist
- [ ] Warning nếu files missing

---

## Technical Requirements

### Performance
- Xử lý thư viện 1000+ bài nhạc mượt mà
- Virtual scrolling cho large lists
- Lazy loading thumbnails
- Video encoding sử dụng FFmpeg (bundled)
- Multi-threaded encoding

### Technology Stack
- **Frontend:** React + TypeScript + TailwindCSS
- **Backend:** Rust + Tauri
- **Video Processing:** FFmpeg (via Rust bindings)
- **Audio:** Web Audio API cho preview
- **State Management:** Zustand hoặc Redux Toolkit
- **Storage:** SQLite cho metadata, File system cho media

### File Structure
```
src/
├── components/
│   ├── Gallery/
│   │   ├── VideoGallery.tsx
│   │   ├── MusicGallery.tsx
│   │   └── GalleryItem.tsx
│   ├── Player/
│   │   ├── VideoPlayer.tsx
│   │   ├── AudioPlayer.tsx
│   │   └── MiniPlayer.tsx
│   ├── Selection/
│   │   ├── SongSelector.tsx
│   │   ├── RandomPicker.tsx
│   │   └── SelectedList.tsx
│   ├── Export/
│   │   ├── ExportSettings.tsx
│   │   ├── ExportProgress.tsx
│   │   └── BatchExport.tsx
│   └── common/
├── hooks/
├── stores/
├── utils/
└── types/

src-tauri/
├── src/
│   ├── commands/
│   │   ├── video.rs
│   │   ├── audio.rs
│   │   └── export.rs
│   ├── services/
│   │   ├── ffmpeg.rs
│   │   └── file_manager.rs
│   └── main.rs
```

---

## UI/UX Wireframe Concept

### Main Layout
```
┌─────────────────────────────────────────────────────────────────┐
│  Quick Video Editor                              [_] [□] [X]    │
├─────────────────────────────────────────────────────────────────┤
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐           │
│  │  Video   │ │  Intro   │ │  Music   │ │  Export  │           │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘           │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌─────────────────────────────────┐  ┌──────────────────────┐ │
│  │        MUSIC GALLERY            │  │   Selected Songs     │ │
│  │                                 │  │                      │ │
│  │  [🔍 Search...]  [Grid] [List]  │  │   1. Song A  [x]     │ │
│  │                                 │  │      🏷️ Lofi, Chill   │ │
│  │  Categories:                    │  │   2. Song B  [x]     │ │
│  │  [Lofi] [Chill] [Epic] [+Add]  │  │      🏷️ Epic          │ │
│  │  Filter: ○ AND  ● OR            │  │   3. Song C  [x]     │ │
│  │                                 │  │      🏷️ Chill, Happy  │ │
│  │  ┌─────┐ ┌─────┐ ┌─────┐       │  │                      │ │
│  │  │ ♪   │ │ ♪   │ │ ♪   │       │  │   Total: 3 songs     │ │
│  │  │Song1│ │Song2│ │Song3│       │  │   Duration: 9:45     │ │
│  │  │3:20 │ │2:45 │ │4:10 │       │  │                      │ │
│  │  │Lofi │ │Chill│ │Epic │       │  │  ┌─────────────────┐  │ │
│  │  └─────┘ └─────┘ └─────┘       │  │  │ Random: [5] [🎲]│  │ │
│  │                                 │  │  └─────────────────┘  │ │
│  │  ┌─────┐ ┌─────┐ ┌─────┐       │  │                      │ │
│  │  │ ♪   │ │ ♪   │ │ ♪   │       │  │  [Clear] [Preview]   │ │
│  │  │Song4│ │Song5│ │Song6│       │  │                      │ │
│  │  └─────┘ └─────┘ └─────┘       │  └──────────────────────┘ │
│  │                                 │                           │
│  └─────────────────────────────────┘                           │
│                                                                 │
│  ┌─────────────────────────────────────────────────────────────┐│
│  │  ▶ Now Playing: Song A - Artist Name     ━━━━━●━━━ 1:23    ││
│  └─────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

### Category Manager Modal
```
┌─────────────────────────────────────────┐
│  Manage Categories              [X]     │
├─────────────────────────────────────────┤
│                                         │
│  ┌─────────────────────────────────┐    │
│  │ + Add new category...           │    │
│  └─────────────────────────────────┘    │
│                                         │
│  ┌─────┬───────────────┬─────┬─────┐   │
│  │ 🔴  │ Lofi          │ 125 │ ✏️ 🗑️│   │
│  ├─────┼───────────────┼─────┼─────┤   │
│  │ 🔵  │ Chill         │  89 │ ✏️ 🗑️│   │
│  ├─────┼───────────────┼─────┼─────┤   │
│  │ 🟡  │ Energetic     │  56 │ ✏️ 🗑️│   │
│  ├─────┼───────────────┼─────┼─────┤   │
│  │ 🟢  │ Happy         │  43 │ ✏️ 🗑️│   │
│  ├─────┼───────────────┼─────┼─────┤   │
│  │ 🟣  │ Epic          │  31 │ ✏️ 🗑️│   │
│  └─────┴───────────────┴─────┴─────┘   │
│                                         │
│              [Close]                    │
└─────────────────────────────────────────┘
```

### Assign Category Dialog (on upload or edit)
```
┌─────────────────────────────────────────┐
│  Assign Categories              [X]     │
├─────────────────────────────────────────┤
│                                         │
│  Song: "Summer Vibes - Artist"          │
│                                         │
│  Select categories:                     │
│  ┌─────────────────────────────────┐    │
│  │ ☑️ 🔴 Lofi                       │    │
│  │ ☑️ 🔵 Chill                      │    │
│  │ ☐ 🟡 Energetic                   │    │
│  │ ☐ 🟢 Happy                       │    │
│  │ ☐ 🟣 Epic                        │    │
│  │ ☐ 🟠 Ambient                     │    │
│  └─────────────────────────────────┘    │
│                                         │
│  [+ Create new category]                │
│                                         │
│         [Cancel]  [Save]                │
└─────────────────────────────────────────┘
```

---

## Priority & Roadmap

### Phase 1 - MVP (Core Features)
1. Video Gallery (upload, preview)
2. Intro Gallery (upload, preview)
3. Music Gallery (upload, preview, listen)
4. Manual song selection
5. Basic export (single video, 1080p)

### Phase 2 - Enhanced Selection
1. Random song picker
2. Mixed mode selection
3. Batch export

### Phase 3 - Polish & Advanced
1. Project save/load
2. Advanced export settings (4K, bitrate)
3. Crossfade transitions
4. Keyboard shortcuts
5. Dark/Light theme

---

## Success Metrics
- Export video trong < 2 phút cho video 3 phút @ 1080p
- Load 1000 bài nhạc trong < 3 giây
- UI response time < 100ms
- Crash-free rate > 99%

---

## YouTube Video Specifications

### Output Format
| Property | Value |
|----------|-------|
| Aspect Ratio | **16:9** (Landscape) |
| Container | MP4 |
| Video Codec | H.264 (AVC) |
| Audio Codec | AAC-LC |
| Audio Sample Rate | 48kHz |
| Audio Channels | Stereo |

### Recommended Resolutions
| Quality | Resolution | Bitrate (Video) | Bitrate (Audio) |
|---------|------------|-----------------|-----------------|
| 480p | 854x480 | 2.5 Mbps | 128 kbps |
| 720p HD | 1280x720 | 5 Mbps | 192 kbps |
| 1080p FHD | 1920x1080 | 8 Mbps | 256 kbps |
| 1440p 2K | 2560x1440 | 16 Mbps | 320 kbps |
| 4K UHD | 3840x2160 | 35-45 Mbps | 384 kbps |

### Video Input Handling
- Nếu video input không phải 16:9:
  - **Option 1:** Crop to fit (cắt bớt)
  - **Option 2:** Letterbox/Pillarbox (thêm viền đen)
  - **Option 3:** Scale & blur background (scale + blur phần thừa)

---

## Glossary
- **Loop video:** Video chính (~10s) được lặp lại liên tục theo độ dài playlist nhạc (có thể lên tới 100 bài)
- **Intro:** Video overlay với nền trong suốt, hiển thị 1 lần ở đầu video
- **Playlist:** Danh sách bài nhạc được ghép liên tục trong 1 video (tối đa 100 bài)
- **Batch export:** Xuất nhiều video cùng lúc với playlist khác nhau
- **Gallery:** Khu vực hiển thị media dạng grid/list
- **Category:** Thể loại/tag để phân loại nhạc, 1 bài có thể có nhiều category
- **16:9:** Tỷ lệ khung hình chuẩn YouTube (landscape/ngang)
- **Aspect Ratio:** Tỷ lệ chiều rộng : chiều cao của video
