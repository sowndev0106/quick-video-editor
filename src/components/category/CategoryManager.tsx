import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { useCategoryStore, useUIStore } from "@/stores";
import { Modal, Button } from "@/components/ui";
import { CATEGORY_COLORS } from "@/types";

export function CategoryManager() {
  const { categories, createCategory, updateCategory, deleteCategory } = useCategoryStore();
  const { isCategoryManagerOpen, setCategoryManagerOpen } = useUIStore();

  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [color, setColor] = useState(CATEGORY_COLORS[0]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await createCategory(name.trim(), color);
    setName("");
    setColor(CATEGORY_COLORS[0]);
    setIsCreating(false);
  };

  const handleUpdate = async () => {
    if (!editingId || !name.trim()) return;
    await updateCategory(editingId, { name: name.trim(), color });
    setEditingId(null);
    setName("");
    setColor(CATEGORY_COLORS[0]);
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this category? Songs will not be deleted.")) {
      await deleteCategory(id);
    }
  };

  const startEditing = (category: (typeof categories)[0]) => {
    setEditingId(category.id);
    setName(category.name);
    setColor(category.color);
    setIsCreating(false);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setIsCreating(false);
    setName("");
    setColor(CATEGORY_COLORS[0]);
  };

  return (
    <Modal
      isOpen={isCategoryManagerOpen}
      onClose={() => setCategoryManagerOpen(false)}
      title="Manage Categories"
      size="lg"
    >
      <div className="space-y-4">
        {/* Add new category button */}
        {!isCreating && !editingId && (
          <Button
            variant="secondary"
            onClick={() => setIsCreating(true)}
            className="w-full justify-center"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New Category
          </Button>
        )}

        {/* Create/Edit form */}
        {(isCreating || editingId) && (
          <div className="p-4 bg-gray-50 rounded-lg space-y-4">
            <input
              type="text"
              placeholder="Category name..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
            />

            {/* Color picker */}
            <div>
              <label className="text-sm text-gray-600 mb-2 block">Color</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`w-8 h-8 rounded-full transition-transform ${
                      color === c ? "ring-2 ring-offset-2 ring-gray-400 scale-110" : ""
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={cancelEdit}>
                Cancel
              </Button>
              <Button onClick={editingId ? handleUpdate : handleCreate}>
                {editingId ? "Update" : "Create"}
              </Button>
            </div>
          </div>
        )}

        {/* Category list */}
        <div className="divide-y divide-gray-100">
          {categories.map((category) => (
            <div
              key={category.id}
              className="flex items-center gap-3 py-3"
            >
              <span
                className="w-4 h-4 rounded-full flex-shrink-0"
                style={{ backgroundColor: category.color }}
              />
              <span className="flex-1 font-medium text-gray-900">{category.name}</span>
              <span className="text-sm text-gray-500">{category.trackCount} songs</span>
              <button
                onClick={() => startEditing(category)}
                className="p-1 text-gray-400 hover:text-gray-600"
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDelete(category.id)}
                className="p-1 text-gray-400 hover:text-red-500"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}

          {categories.length === 0 && (
            <p className="text-center text-gray-500 py-8">
              No categories yet. Create one to organize your music.
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
