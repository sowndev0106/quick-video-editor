import { useEffect, useState } from "react";
import { Upload, Grid, List, Trash2, Film, AlertTriangle } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import toast from "react-hot-toast";
import { useVideoStore, useUIStore } from "@/stores";
import { Button, GallerySkeleton } from "@/components/ui";
import { IntroGalleryItem } from "./IntroGalleryItem";
import { VideoPreviewModal } from "./VideoPreviewModal";
import { cn, formatDuration } from "@/utils";
import type { Intro } from "@/types";

export function IntroGallery() {
  const {
    intros,
    isLoading,
    isImporting,
    fetchIntros,
    importIntro,
    deleteIntro,
    selectedIntroId,
    selectIntro,
  } = useVideoStore();

  const { introViewMode, setIntroViewMode } = useUIStore();
  const [previewIntro, setPreviewIntro] = useState<Intro | null>(null);

  useEffect(() => {
    fetchIntros();
  }, []);

  const handleDoubleClick = (intro: Intro) => {
    setPreviewIntro(intro);
  };

  const handleImportIntro = async () => {
    const files = await open({
      multiple: true,
      filters: [
        { name: "Video Files", extensions: ["mp4", "mov", "webm", "gif", "mkv"] },
      ],
    });

    if (files && files.length > 0) {
      const fileList = Array.isArray(files) ? files : [files];
      for (const file of fileList) {
        try {
          const intro = await importIntro(file);
          if (!intro.hasAlpha) {
            toast("This video doesn't have transparency. Overlay may not work as expected.", {
              icon: <AlertTriangle className="w-5 h-5 text-yellow-500" />,
              duration: 5000,
            });
          } else {
            toast.success("Intro imported successfully");
          }
        } catch (error) {
          toast.error(`Failed to import intro: ${error}`);
        }
      }
    }
  };

  const handleDeleteIntro = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this intro?")) {
      try {
        await deleteIntro(id);
        toast.success("Intro deleted");
      } catch (error) {
        toast.error(`Failed to delete intro: ${error}`);
      }
    }
  };

  const selectedIntro = intros.find((i) => i.id === selectedIntroId);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button onClick={handleImportIntro} isLoading={isImporting}>
            <Upload className="w-4 h-4 mr-2" />
            Import Intros
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setIntroViewMode("grid")}
              className={cn(
                "p-2",
                introViewMode === "grid" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIntroViewMode("list")}
              className={cn(
                "p-2",
                introViewMode === "list" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-800">
        <p className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4" />
          For best results, use videos with transparency (WebM with alpha, MOV with ProRes 4444)
        </p>
      </div>

      {/* Selected intro info */}
      {selectedIntro && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-indigo-900 flex items-center gap-2">
                Selected: {selectedIntro.name}
                {!selectedIntro.hasAlpha && (
                  <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">
                    No Transparency
                  </span>
                )}
              </h3>
              <p className="text-sm text-indigo-700">
                {selectedIntro.width}x{selectedIntro.height} | {formatDuration(selectedIntro.durationMs)}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDeleteIntro(selectedIntro.id)}
            >
              <Trash2 className="w-4 h-4 text-red-500" />
            </Button>
          </div>
        </div>
      )}

      {/* Intro grid/list */}
      {isLoading ? (
        <GallerySkeleton count={8} type="video" />
      ) : intros.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Film className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No intro videos yet</p>
          <p className="text-sm">Import video intros with transparency to overlay on your videos</p>
        </div>
      ) : (
        <div
          className={cn(
            introViewMode === "grid"
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "space-y-2"
          )}
        >
          {intros.map((intro) => (
            <IntroGalleryItem
              key={intro.id}
              intro={intro}
              isSelected={selectedIntroId === intro.id}
              viewMode={introViewMode}
              onSelect={() => selectIntro(intro.id === selectedIntroId ? null : intro.id)}
              onDelete={() => handleDeleteIntro(intro.id)}
              onDoubleClick={() => handleDoubleClick(intro)}
            />
          ))}
        </div>
      )}

      {/* Intro Preview Modal */}
      <VideoPreviewModal
        isOpen={!!previewIntro}
        onClose={() => setPreviewIntro(null)}
        video={previewIntro}
        type="intro"
      />
    </div>
  );
}
