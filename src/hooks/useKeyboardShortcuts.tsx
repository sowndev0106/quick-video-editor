import { useEffect, useCallback } from "react";
import { useAudioPlayerStore, useMusicStore, useSelectionStore, useUIStore } from "@/stores";

interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  action: () => void;
  description: string;
  global?: boolean; // If true, works even when inputs are focused
}

export function useKeyboardShortcuts() {
  const { toggle, currentTrack } = useAudioPlayerStore();
  const { selectAll, clearSelection } = useMusicStore();
  const { selectedTracks, removeTrack } = useSelectionStore();
  const {
    isCategoryManagerOpen,
    setCategoryManagerOpen,
    activeTab,
  } = useUIStore();

  const shortcuts: KeyboardShortcut[] = [
    // Playback
    {
      key: " ",
      action: () => {
        if (currentTrack) {
          toggle();
        }
      },
      description: "Play/Pause",
      global: false,
    },

    // Selection
    {
      key: "a",
      ctrl: true,
      action: () => {
        if (activeTab === "music") {
          selectAll();
        }
      },
      description: "Select all tracks",
    },

    {
      key: "Escape",
      action: () => {
        // Close any open modal
        if (isCategoryManagerOpen) {
          setCategoryManagerOpen(false);
        }
        // Clear selection
        clearSelection();
      },
      description: "Close modal / Clear selection",
      global: true,
    },

    {
      key: "Delete",
      action: () => {
        // Remove selected tracks from sidebar
        if (selectedTracks.length > 0) {
          selectedTracks.forEach(track => removeTrack(track.id));
        }
      },
      description: "Remove selected from playlist",
    },

    {
      key: "Backspace",
      action: () => {
        // Alternative to Delete
        if (selectedTracks.length > 0) {
          selectedTracks.forEach(track => removeTrack(track.id));
        }
      },
      description: "Remove selected from playlist",
    },
  ];

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    // Don't trigger shortcuts when typing in inputs
    const target = e.target as HTMLElement;
    const isInput = target.tagName === "INPUT" ||
                   target.tagName === "TEXTAREA" ||
                   target.isContentEditable;

    for (const shortcut of shortcuts) {
      // Skip non-global shortcuts when in input
      if (isInput && !shortcut.global) continue;

      const keyMatch = e.key === shortcut.key ||
                      e.key.toLowerCase() === shortcut.key.toLowerCase();
      const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : !(e.ctrlKey || e.metaKey);
      const shiftMatch = shortcut.shift ? e.shiftKey : !e.shiftKey;
      const altMatch = shortcut.alt ? e.altKey : !e.altKey;

      if (keyMatch && ctrlMatch && shiftMatch && altMatch) {
        e.preventDefault();
        shortcut.action();
        break;
      }
    }
  }, [shortcuts]);

  useEffect(() => {
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  return shortcuts;
}

// Component to display available shortcuts
export function KeyboardShortcutsHelp() {
  const shortcuts = [
    { keys: ["Space"], description: "Play/Pause audio" },
    { keys: ["Ctrl", "A"], description: "Select all tracks" },
    { keys: ["Escape"], description: "Close modal / Clear selection" },
    { keys: ["Delete"], description: "Remove from playlist" },
    { keys: ["Shift", "Click"], description: "Select range" },
    { keys: ["Ctrl", "Click"], description: "Toggle selection" },
  ];

  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-gray-900">Keyboard Shortcuts</h3>
      <div className="space-y-1">
        {shortcuts.map((shortcut, i) => (
          <div key={i} className="flex items-center justify-between text-sm">
            <span className="text-gray-600">{shortcut.description}</span>
            <div className="flex gap-1">
              {shortcut.keys.map((key, j) => (
                <kbd
                  key={j}
                  className="px-2 py-0.5 bg-gray-100 border border-gray-300 rounded text-xs font-mono"
                >
                  {key}
                </kbd>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
