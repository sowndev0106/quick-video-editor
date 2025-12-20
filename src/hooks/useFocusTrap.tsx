import { useEffect, useRef, useCallback } from "react";

const FOCUSABLE_SELECTORS = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

interface UseFocusTrapOptions {
  enabled?: boolean;
  autoFocus?: boolean;
  returnFocus?: boolean;
}

export function useFocusTrap<T extends HTMLElement>({
  enabled = true,
  autoFocus = true,
  returnFocus = true,
}: UseFocusTrapOptions = {}) {
  const containerRef = useRef<T>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  const getFocusableElements = useCallback(() => {
    if (!containerRef.current) return [];
    return Array.from(
      containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTORS)
    ).filter((el) => el.offsetParent !== null); // Filter out hidden elements
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled || e.key !== "Tab") return;

      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey) {
        // Shift + Tab: go backwards
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab: go forwards
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    },
    [enabled, getFocusableElements]
  );

  useEffect(() => {
    if (!enabled) return;

    // Store the previously focused element
    previousActiveElement.current = document.activeElement as HTMLElement;

    // Auto focus first focusable element
    if (autoFocus) {
      const focusableElements = getFocusableElements();
      if (focusableElements.length > 0) {
        // Small delay to ensure element is mounted
        requestAnimationFrame(() => {
          focusableElements[0].focus();
        });
      }
    }

    // Add keydown listener
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);

      // Return focus to previously focused element
      if (returnFocus && previousActiveElement.current) {
        previousActiveElement.current.focus();
      }
    };
  }, [enabled, autoFocus, returnFocus, getFocusableElements, handleKeyDown]);

  return containerRef;
}

// Hook for roving tabindex navigation (for lists, grids, etc.)
interface UseRovingTabIndexOptions {
  orientation?: "horizontal" | "vertical" | "both";
  loop?: boolean;
  onSelect?: (index: number) => void;
}

export function useRovingTabIndex(
  itemCount: number,
  {
    orientation = "vertical",
    loop = true,
    onSelect,
  }: UseRovingTabIndexOptions = {}
) {
  const currentIndex = useRef(0);
  const itemRefs = useRef<(HTMLElement | null)[]>([]);

  const setItemRef = useCallback((index: number) => (el: HTMLElement | null) => {
    itemRefs.current[index] = el;
  }, []);

  const focusItem = useCallback((index: number) => {
    const item = itemRefs.current[index];
    if (item) {
      item.focus();
      currentIndex.current = index;
    }
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const { key } = e;
      let nextIndex = currentIndex.current;

      const isVertical = orientation === "vertical" || orientation === "both";
      const isHorizontal = orientation === "horizontal" || orientation === "both";

      if (key === "ArrowDown" && isVertical) {
        e.preventDefault();
        nextIndex = currentIndex.current + 1;
      } else if (key === "ArrowUp" && isVertical) {
        e.preventDefault();
        nextIndex = currentIndex.current - 1;
      } else if (key === "ArrowRight" && isHorizontal) {
        e.preventDefault();
        nextIndex = currentIndex.current + 1;
      } else if (key === "ArrowLeft" && isHorizontal) {
        e.preventDefault();
        nextIndex = currentIndex.current - 1;
      } else if (key === "Home") {
        e.preventDefault();
        nextIndex = 0;
      } else if (key === "End") {
        e.preventDefault();
        nextIndex = itemCount - 1;
      } else if (key === "Enter" || key === " ") {
        e.preventDefault();
        onSelect?.(currentIndex.current);
        return;
      } else {
        return;
      }

      // Handle looping
      if (loop) {
        if (nextIndex < 0) nextIndex = itemCount - 1;
        if (nextIndex >= itemCount) nextIndex = 0;
      } else {
        nextIndex = Math.max(0, Math.min(nextIndex, itemCount - 1));
      }

      focusItem(nextIndex);
    },
    [itemCount, orientation, loop, onSelect, focusItem]
  );

  const getItemProps = useCallback(
    (index: number) => ({
      ref: setItemRef(index),
      tabIndex: index === currentIndex.current ? 0 : -1,
      onKeyDown: handleKeyDown,
      onFocus: () => {
        currentIndex.current = index;
      },
    }),
    [setItemRef, handleKeyDown]
  );

  return {
    getItemProps,
    focusItem,
    currentIndex: currentIndex.current,
  };
}
