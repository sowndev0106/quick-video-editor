import { useState, useEffect, useMemo } from "react";
import { Plus, Check, Minus } from "lucide-react";
import { Modal, Button } from "@/components/ui";
import { useCategoryStore, useMusicStore } from "@/stores";
import { categoryService } from "@/services";
import { CATEGORY_COLORS } from "@/types";
import { cn } from "@/utils";

interface CategoryAssignDialogProps {
  isOpen: boolean;
  onClose: () => void;
  musicIds: string[];
  onAssigned?: () => void;
}

export function CategoryAssignDialog({
  isOpen,
  onClose,
  musicIds,
  onAssigned,
}: CategoryAssignDialogProps) {
  const { categories, fetchCategories, createCategory } = useCategoryStore();
  const { fetchTracks } = useMusicStore();

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<Set<string>>(new Set());
  const [initialCategoryIds, setInitialCategoryIds] = useState<Set<string>>(new Set());
  const [partialCategoryIds, setPartialCategoryIds] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryColor, setNewCategoryColor] = useState(CATEGORY_COLORS[0]);

  // Fetch current categories for selected music
  useEffect(() => {
    if (!isOpen || musicIds.length === 0) return;

    const loadCategories = async () => {
      setIsLoading(true);
      try {
        // Get categories for each music track
        const categoryPromises = musicIds.map((id) =>
          categoryService.getMusicCategories(id)
        );
        const results = await Promise.all(categoryPromises);

        // Count how many tracks have each category
        const categoryCounts = new Map<string, number>();
        results.forEach((trackCategories) => {
          trackCategories.forEach((cat) => {
            categoryCounts.set(cat.id, (categoryCounts.get(cat.id) || 0) + 1);
          });
        });

        // Determine which categories are fully selected, partially selected
        const fullySelected = new Set<string>();
        const partial = new Set<string>();

        categoryCounts.forEach((count, categoryId) => {
          if (count === musicIds.length) {
            fullySelected.add(categoryId);
          } else {
            partial.add(categoryId);
          }
        });

        setSelectedCategoryIds(new Set([...fullySelected, ...partial]));
        setInitialCategoryIds(new Set([...fullySelected, ...partial]));
        setPartialCategoryIds(partial);
      } catch (error) {
        console.error("Failed to load categories:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadCategories();
  }, [isOpen, musicIds]);

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(categoryId)) {
        next.delete(categoryId);
        // Remove from partial if it was partial
        setPartialCategoryIds((p) => {
          const newP = new Set(p);
          newP.delete(categoryId);
          return newP;
        });
      } else {
        next.add(categoryId);
      }
      return next;
    });
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      const category = await createCategory(newCategoryName.trim(), newCategoryColor);
      setSelectedCategoryIds((prev) => new Set([...prev, category.id]));
      setNewCategoryName("");
      setNewCategoryColor(CATEGORY_COLORS[0]);
      setIsCreating(false);
    } catch (error) {
      console.error("Failed to create category:", error);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      // Calculate what to add and remove
      const toAdd = [...selectedCategoryIds].filter(
        (id) => !initialCategoryIds.has(id) || partialCategoryIds.has(id)
      );
      const toRemove = [...initialCategoryIds].filter(
        (id) => !selectedCategoryIds.has(id)
      );

      // Perform assignments and removals
      if (toAdd.length > 0) {
        await categoryService.assignCategories(musicIds, toAdd);
      }
      if (toRemove.length > 0) {
        await categoryService.removeCategories(musicIds, toRemove);
      }

      // Refresh data
      await Promise.all([fetchCategories(), fetchTracks()]);

      onAssigned?.();
      onClose();
    } catch (error) {
      console.error("Failed to save categories:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const hasChanges = useMemo(() => {
    // Check if any category was added or removed
    const addedAny = [...selectedCategoryIds].some((id) => !initialCategoryIds.has(id));
    const removedAny = [...initialCategoryIds].some((id) => !selectedCategoryIds.has(id));
    // Also check if any partial became fully selected
    const promotedPartial = [...partialCategoryIds].some((id) => selectedCategoryIds.has(id));
    return addedAny || removedAny || promotedPartial;
  }, [selectedCategoryIds, initialCategoryIds, partialCategoryIds]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Assign Categories (${musicIds.length} track${musicIds.length > 1 ? "s" : ""})`}
      size="md"
    >
      <div className="space-y-4">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : (
          <>
            {/* Category list */}
            <div className="max-h-64 overflow-y-auto space-y-2">
              {categories.map((category) => {
                const isSelected = selectedCategoryIds.has(category.id);
                const isPartial = partialCategoryIds.has(category.id) && isSelected;

                return (
                  <button
                    key={category.id}
                    onClick={() => handleCategoryToggle(category.id)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-lg border transition-colors",
                      isSelected
                        ? "border-indigo-200 bg-indigo-50"
                        : "border-gray-200 hover:border-gray-300"
                    )}
                  >
                    <div
                      className={cn(
                        "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                        isSelected
                          ? "bg-indigo-600 border-indigo-600"
                          : "border-gray-300"
                      )}
                    >
                      {isSelected && (
                        isPartial ? (
                          <Minus className="w-3 h-3 text-white" strokeWidth={3} />
                        ) : (
                          <Check className="w-3 h-3 text-white" strokeWidth={3} />
                        )
                      )}
                    </div>
                    <span
                      className="w-4 h-4 rounded-full flex-shrink-0"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="flex-1 text-left font-medium text-gray-700">
                      {category.name}
                    </span>
                    <span className="text-sm text-gray-400">
                      {category.trackCount} tracks
                    </span>
                  </button>
                );
              })}

              {categories.length === 0 && !isCreating && (
                <p className="text-center text-gray-500 py-4">
                  No categories yet. Create one below.
                </p>
              )}
            </div>

            {/* Create new category inline */}
            {isCreating ? (
              <div className="p-3 bg-gray-50 rounded-lg space-y-3">
                <input
                  type="text"
                  placeholder="Category name..."
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
                <div className="flex flex-wrap gap-2">
                  {CATEGORY_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setNewCategoryColor(c)}
                      className={cn(
                        "w-6 h-6 rounded-full transition-transform",
                        newCategoryColor === c && "ring-2 ring-offset-1 ring-gray-400 scale-110"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsCreating(false);
                      setNewCategoryName("");
                    }}
                  >
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleCreateCategory}>
                    Create
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setIsCreating(true)}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Create New Category
              </button>
            )}
          </>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSave} isLoading={isSaving} disabled={!hasChanges}>
            Save Changes
          </Button>
        </div>
      </div>
    </Modal>
  );
}

// Bulk category assign for toolbar
interface BulkCategoryAssignProps {
  selectedIds: string[];
}

export function BulkCategoryAssign({ selectedIds }: BulkCategoryAssignProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (selectedIds.length === 0) return null;

  return (
    <>
      <Button variant="secondary" size="sm" onClick={() => setIsOpen(true)}>
        Assign Categories
      </Button>
      <CategoryAssignDialog
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        musicIds={selectedIds}
      />
    </>
  );
}
