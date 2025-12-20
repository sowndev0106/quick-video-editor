import { X, Film, Clock, Maximize2, FileVideo } from "lucide-react";
import { Modal, Button } from "@/components/ui";
import { VideoPlayer } from "@/components/player";
import { Video, Intro } from "@/types";
import { formatDuration, formatFileSize, cn } from "@/utils";

interface VideoPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  video: Video | Intro | null;
  type?: "video" | "intro";
}

export function VideoPreviewModal({
  isOpen,
  onClose,
  video,
  type = "video",
}: VideoPreviewModalProps) {
  if (!video) return null;

  const isIntro = type === "intro";
  const intro = isIntro ? (video as Intro) : null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={video.name || (isIntro ? "Intro Preview" : "Video Preview")}
      size="xl"
    >
      <div className="space-y-4">
        {/* Video Player */}
        <div
          className={cn(
            "relative aspect-video rounded-lg overflow-hidden",
            isIntro && "bg-checkered"
          )}
        >
          <VideoPlayer
            src={video.filePath}
            poster={video.thumbnailPath || undefined}
            className="w-full h-full"
          />
        </div>

        {/* Video Info */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-gray-50 rounded-lg">
          <InfoItem
            icon={<Clock className="w-4 h-4" />}
            label="Duration"
            value={formatDuration(video.durationMs)}
          />
          <InfoItem
            icon={<Maximize2 className="w-4 h-4" />}
            label="Resolution"
            value={`${video.width}x${video.height}`}
          />
          {"fps" in video && (
            <InfoItem
              icon={<Film className="w-4 h-4" />}
              label="FPS"
              value={`${video.fps} fps`}
            />
          )}
          {"fileSize" in video && (
            <InfoItem
              icon={<FileVideo className="w-4 h-4" />}
              label="Size"
              value={formatFileSize(video.fileSize)}
            />
          )}
        </div>

        {/* Intro-specific info */}
        {isIntro && intro && (
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-amber-800">
                Transparency:
              </span>
              <span
                className={cn(
                  "text-sm",
                  intro.hasAlpha ? "text-green-600" : "text-amber-600"
                )}
              >
                {intro.hasAlpha
                  ? "Has alpha channel (transparent)"
                  : "No alpha channel (opaque)"}
              </span>
            </div>
            {!intro.hasAlpha && (
              <p className="text-xs text-amber-700 mt-1">
                This intro video doesn't have transparency. It will be displayed
                with its original background.
              </p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="ghost" onClick={onClose}>
            <X className="w-4 h-4 mr-2" />
            Close
          </Button>
        </div>
      </div>
    </Modal>
  );
}

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
}

function InfoItem({ icon, label, value }: InfoItemProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">{icon}</span>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}
