import { useCategoryStore, useMusicStore } from "@/stores";
import { CategoryChip } from "./CategoryChip";

export function CategoryFilter() {
  const { categories } = useCategoryStore();
  const { filters, setFilter } = useMusicStore();

  const toggleCategory = (categoryId: string) => {
    const newIds = filters.categoryIds.includes(categoryId)
      ? filters.categoryIds.filter((id) => id !== categoryId)
      : [...filters.categoryIds, categoryId];
    setFilter("categoryIds", newIds);
  };

  return (
    <div className="space-y-2">
      {/* Category chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((category) => (
          <CategoryChip
            key={category.id}
            category={category}
            isActive={filters.categoryIds.includes(category.id)}
            onClick={() => toggleCategory(category.id)}
            showCount
          />
        ))}
      </div>

      {/* Filter mode toggle */}
      {filters.categoryIds.length > 1 && (
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-500">Filter mode:</span>
          <label className="flex items-center gap-1 cursor-pointer">
            <input
              type="radio"
              name="filterMode"
              checked={filters.categoryFilterMode === "OR"}
              onChange={() => setFilter("categoryFilterMode", "OR")}
              className="text-indigo-600 focus:ring-indigo-500"
            />
            <span>Any (OR)</span>
          </label>
          <label className="flex items-center gap-1 cursor-pointer">
            <input
              type="radio"
              name="filterMode"
              checked={filters.categoryFilterMode === "AND"}
              onChange={() => setFilter("categoryFilterMode", "AND")}
              className="text-indigo-600 focus:ring-indigo-500"
            />
            <span>All (AND)</span>
          </label>
        </div>
      )}
    </div>
  );
}
