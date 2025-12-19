import { useCallback, ReactNode } from "react";
import { useDropzone, Accept } from "react-dropzone";
import { Upload, FolderOpen } from "lucide-react";
import { cn } from "@/utils";

interface UploadDropzoneProps {
  onFilesSelected: (files: string[]) => void;
  accept?: Accept;
  multiple?: boolean;
  disabled?: boolean;
  className?: string;
  icon?: ReactNode;
  title?: string;
  subtitle?: string;
}

export function UploadDropzone({
  onFilesSelected,
  accept,
  multiple = true,
  disabled = false,
  className,
  icon,
  title = "Drop files here",
  subtitle = "or click to browse",
}: UploadDropzoneProps) {
  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      // Convert File objects to file paths
      // In Tauri, we need to use the webkitRelativePath or handle this differently
      // For now, we'll use the file path property that Tauri provides
      const paths = acceptedFiles.map((file) => (file as any).path || file.name);
      onFilesSelected(paths.filter(Boolean));
    },
    [onFilesSelected]
  );

  const { getRootProps, getInputProps, isDragActive, isDragAccept, isDragReject } =
    useDropzone({
      onDrop,
      accept,
      multiple,
      disabled,
    });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
        isDragActive && "border-indigo-500 bg-indigo-50",
        isDragAccept && "border-green-500 bg-green-50",
        isDragReject && "border-red-500 bg-red-50",
        !isDragActive && "border-gray-300 hover:border-gray-400 hover:bg-gray-50",
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-2">
        {icon || (
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center">
            {isDragActive ? (
              <FolderOpen className="w-6 h-6 text-indigo-500" />
            ) : (
              <Upload className="w-6 h-6 text-gray-400" />
            )}
          </div>
        )}
        <div>
          <p className="text-sm font-medium text-gray-700">
            {isDragActive ? "Drop files here..." : title}
          </p>
          <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}

// Preset dropzones for different media types
export function VideoDropzone({
  onFilesSelected,
  ...props
}: Omit<UploadDropzoneProps, "accept">) {
  return (
    <UploadDropzone
      onFilesSelected={onFilesSelected}
      accept={{
        "video/*": [".mp4", ".mov", ".avi", ".mkv", ".webm"],
      }}
      title="Drop video files here"
      subtitle="MP4, MOV, AVI, MKV, WebM"
      {...props}
    />
  );
}

export function IntroDropzone({
  onFilesSelected,
  ...props
}: Omit<UploadDropzoneProps, "accept">) {
  return (
    <UploadDropzone
      onFilesSelected={onFilesSelected}
      accept={{
        "video/*": [".webm", ".mov"],
      }}
      title="Drop intro files here"
      subtitle="WebM or MOV with alpha channel"
      {...props}
    />
  );
}

export function AudioDropzone({
  onFilesSelected,
  ...props
}: Omit<UploadDropzoneProps, "accept">) {
  return (
    <UploadDropzone
      onFilesSelected={onFilesSelected}
      accept={{
        "audio/*": [".mp3", ".wav", ".flac", ".aac", ".ogg", ".m4a"],
      }}
      title="Drop audio files here"
      subtitle="MP3, WAV, FLAC, AAC, OGG, M4A"
      {...props}
    />
  );
}
