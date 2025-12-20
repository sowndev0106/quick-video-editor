import { useEffect, useState } from "react";
import { Upload, Grid, List, Trash2, Video as VideoIcon } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import toast from "react-hot-toast";
import { useVideoStore, useUIStore } from "@/stores";
import { Button, GallerySkeleton } from "@/components/ui";
import { VideoGalleryItem } from "./VideoGalleryItem";
import { VideoPreviewModal } from "./VideoPreviewModal";
import { cn, formatDuration, formatFileSize } from "@/utils";
import type { Video } from "@/types";

export function VideoGallery() {
  const {
    videos,
    isLoading,
    isImporting,
    fetchVideos,
    importVideo,
    deleteVideo,
    selectedVideoId,
    selectVideo,
  } = useVideoStore();

  const { videoViewMode, setVideoViewMode } = useUIStore();
  const [previewVideo, setPreviewVideo] = useState<Video | null>(null);

  useEffect(() => {
    fetchVideos();
  }, []);

  const handleDoubleClick = (video: Video) => {
    setPreviewVideo(video);
  };

  const handleImportVideo = async () => {
    const files = await open({
      multiple: true,
      filters: [
        { name: "Video Files", extensions: ["mp4", "mkv", "webm", "avi", "mov"] },
      ],
    });

    if (files && files.length > 0) {
      const fileList = Array.isArray(files) ? files : [files];
      for (const file of fileList) {
        try {
          await importVideo(file);
          toast.success("Video imported successfully");
        } catch (error) {
          toast.error(`Failed to import video: ${error}`);
        }
      }
    }
  };

  const handleDeleteVideo = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this video?")) {
      try {
        await deleteVideo(id);
        toast.success("Video deleted");
      } catch (error) {
        toast.error(`Failed to delete video: ${error}`);
      }
    }
  };

  const selectedVideo = videos.find((v) => v.id === selectedVideoId);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button onClick={handleImportVideo} isLoading={isImporting}>
            <Upload className="w-4 h-4 mr-2" />
            Import Videos
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setVideoViewMode("grid")}
              className={cn(
                "p-2",
                videoViewMode === "grid" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setVideoViewMode("list")}
              className={cn(
                "p-2",
                videoViewMode === "list" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Selected video info */}
      {selectedVideo && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-indigo-900">Selected: {selectedVideo.name}</h3>
              <p className="text-sm text-indigo-700">
                {selectedVideo.width}x{selectedVideo.height} | {formatDuration(selectedVideo.durationMs)} |{" "}
                {formatFileSize(selectedVideo.fileSize)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDeleteVideo(selectedVideo.id)}
            >
              <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
          </div>
        </div>
      )}

      {/* Video grid/list */}
      {isLoading ? (
        <GallerySkeleton count={8} type="video" />
      ) : videos.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <VideoIcon className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No videos yet</p>
          <p className="text-sm">Import video files to get started</p>
        </div>
      ) : (
        <div
          className={cn(
            videoViewMode === "grid"
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "space-y-2"
          )}
        >
          {videos.map((video) => (
            <VideoGalleryItem
              key={video.id}
              video={video}
              isSelected={selectedVideoId === video.id}
              viewMode={videoViewMode}
              onSelect={() => selectVideo(video.id === selectedVideoId ? null : video.id)}
              onDelete={() => handleDeleteVideo(video.id)}
              onDoubleClick={() => handleDoubleClick(video)}
            />
          ))}
        </div>
      )}

      {/* Video Preview Modal */}
      <VideoPreviewModal
        isOpen={!!previewVideo}
        onClose={() => setPreviewVideo(null)}
        video={previewVideo}
        type="video"
      />
    </div>
  );
}
