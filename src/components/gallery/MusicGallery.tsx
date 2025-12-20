import { useEffect, useCallback, useMemo, useRef } from "react";
import { FolderOpen, Upload, Search, Grid, List, Settings, ArrowUpDown } from "lucide-react";
import { open } from "@tauri-apps/plugin-dialog";
import { useMusicStore, useCategoryStore, useUIStore, useSelectionStore, useAudioPlayerStore } from "@/stores";
import { Button, VirtualizedList, VirtualizedGrid, Dropdown } from "@/components/ui";
import { MusicGalleryItem } from "./MusicGalleryItem";
import { CategoryFilter } from "@/components/category/CategoryFilter";
import { cn } from "@/utils";
import type { MusicTrack, MusicFilters } from "@/types";

type SortOption = `${MusicFilters["sortBy"]}_${MusicFilters["sortOrder"]}`;

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "createdAt_desc", label: "Newest First" },
  { value: "createdAt_asc", label: "Oldest First" },
  { value: "title_asc", label: "Title A-Z" },
  { value: "title_desc", label: "Title Z-A" },
  { value: "artist_asc", label: "Artist A-Z" },
  { value: "artist_desc", label: "Artist Z-A" },
  { value: "duration_asc", label: "Shortest First" },
  { value: "duration_desc", label: "Longest First" },
];

export function MusicGallery() {
  const {
    tracks,
    isLoading,
    isImporting,
    fetchTracks,
    importTracks,
    importFolder,
    filters,
    setFilter,
    currentPage,
    totalPages,
    setPage,
  } = useMusicStore();

  const { currentTrack, setTrack } = useAudioPlayerStore();

  const { fetchCategories, categories } = useCategoryStore();
  const { musicViewMode, setMusicViewMode, setCategoryManagerOpen } = useUIStore();
  const { addTrack, addTracks, removeTrack, selectedTracks } = useSelectionStore();

  // Create a Set of selected IDs from selectionStore for quick lookup
  const selectedIds = useMemo(() =>
    new Set(selectedTracks.map(t => t.id)),
    [selectedTracks]
  );

  useEffect(() => {
    fetchTracks();
    fetchCategories();
  }, []);

  const handleImportFiles = async () => {
    const files = await open({
      multiple: true,
      filters: [
        { name: "Audio Files", extensions: ["mp3", "wav", "flac", "aac", "ogg", "m4a"] },
      ],
    });

    if (files && files.length > 0) {
      await importTracks(files as string[]);
    }
  };

  const handleImportFolder = async () => {
    const folder = await open({
      directory: true,
    });

    if (folder) {
      await importFolder(folder as string);
    }
  };

  // Track last selected index for Shift+click range selection
  const lastSelectedIndexRef = useRef<number>(-1);

  const handleTrackSelect = useCallback((track: MusicTrack, e: React.MouseEvent) => {
    const trackIndex = tracks.findIndex(t => t.id === track.id);
    const isCurrentlySelected = selectedIds.has(track.id);

    if (e.shiftKey && lastSelectedIndexRef.current >= 0) {
      // Shift+click: select range
      const start = Math.min(lastSelectedIndexRef.current, trackIndex);
      const end = Math.max(lastSelectedIndexRef.current, trackIndex);
      const tracksInRange = tracks.slice(start, end + 1);
      // Add all tracks in range that aren't already selected
      const newTracks = tracksInRange.filter(t => !selectedIds.has(t.id));
      if (newTracks.length > 0) {
        addTracks(newTracks);
      }
    } else if (e.ctrlKey || e.metaKey) {
      // Ctrl/Cmd+click: toggle single item
      if (isCurrentlySelected) {
        removeTrack(track.id);
      } else {
        addTrack(track);
      }
      lastSelectedIndexRef.current = trackIndex;
    } else {
      // Normal click: toggle single item
      if (isCurrentlySelected) {
        removeTrack(track.id);
      } else {
        addTrack(track);
      }
      lastSelectedIndexRef.current = trackIndex;
    }
  }, [tracks, selectedIds, addTrack, addTracks, removeTrack]);

  // Use virtualization for lists with more than 50 items
  const useVirtualization = tracks.length > 50;

  // Get number of columns based on viewport width (for grid view)
  const gridColumns = useMemo(() => {
    if (typeof window === "undefined") return 4;
    const width = window.innerWidth;
    if (width < 768) return 2;
    if (width < 1024) return 3;
    return 4;
  }, []);

  const renderTrackItem = useCallback((track: MusicTrack) => (
    <MusicGalleryItem
      key={track.id}
      track={track}
      isSelected={selectedIds.has(track.id)}
      isPlaying={currentTrack?.id === track.id}
      viewMode={musicViewMode}
      onSelect={(e) => handleTrackSelect(track, e)}
      onPlay={() => setTrack(track)}
    />
  ), [selectedIds, currentTrack, musicViewMode, handleTrackSelect, setTrack]);

  const getTrackKey = useCallback((track: MusicTrack) => track.id, []);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button onClick={handleImportFiles} isLoading={isImporting}>
            <Upload className="w-4 h-4 mr-2" />
            Import Files
          </Button>
          <Button variant="secondary" onClick={handleImportFolder} isLoading={isImporting}>
            <FolderOpen className="w-4 h-4 mr-2" />
            Import Folder
          </Button>
        </div>

        <div className="flex items-center gap-2">
          {/* View mode toggle */}
          <div className="flex border border-gray-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setMusicViewMode("grid")}
              className={cn(
                "p-2",
                musicViewMode === "grid" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <Grid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setMusicViewMode("list")}
              className={cn(
                "p-2",
                musicViewMode === "list" ? "bg-gray-100 text-gray-900" : "text-gray-500"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>

          <Button variant="ghost" onClick={() => setCategoryManagerOpen(true)}>
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Search and filters */}
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by title or artist..."
              value={filters.search}
              onChange={(e) => setFilter("search", e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-gray-400" />
            <Dropdown
              options={sortOptions}
              value={`${filters.sortBy}_${filters.sortOrder}` as SortOption}
              onChange={(value) => {
                const [sortBy, sortOrder] = value.split("_") as [MusicFilters["sortBy"], MusicFilters["sortOrder"]];
                setFilter("sortBy", sortBy);
                setFilter("sortOrder", sortOrder);
              }}
              size="sm"
              className="w-40"
            />
          </div>
        </div>

        {categories.length > 0 && <CategoryFilter />}
      </div>

      {/* Track list */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
        </div>
      ) : tracks.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <Music className="w-12 h-12 mx-auto mb-4 text-gray-300" />
          <p>No music tracks yet</p>
          <p className="text-sm">Import audio files to get started</p>
        </div>
      ) : useVirtualization ? (
        /* Virtualized list for large datasets */
        musicViewMode === "grid" ? (
          <VirtualizedGrid
            items={tracks}
            itemHeight={180}
            columns={gridColumns}
            gap={16}
            overscan={3}
            className="h-[calc(100vh-300px)]"
            renderItem={renderTrackItem}
            getItemKey={getTrackKey}
          />
        ) : (
          <VirtualizedList
            items={tracks}
            itemHeight={72}
            overscan={5}
            className="h-[calc(100vh-300px)]"
            renderItem={renderTrackItem}
            getItemKey={getTrackKey}
          />
        )
      ) : (
        /* Standard rendering for smaller lists */
        <div
          className={cn(
            musicViewMode === "grid"
              ? "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              : "space-y-2"
          )}
        >
          {tracks.map((track) => renderTrackItem(track))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage <= 1}
            onClick={() => setPage(currentPage - 1)}
          >
            Previous
          </Button>
          <span className="text-sm text-gray-600">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={currentPage >= totalPages}
            onClick={() => setPage(currentPage + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}

function Music({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
      />
    </svg>
  );
}
