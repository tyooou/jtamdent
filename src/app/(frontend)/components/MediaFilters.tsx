"use client";

type MediaFiltersProps = {
  categories: string[];
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
};

export default function MediaFilters({ categories, selectedCategory, onCategoryChange }: MediaFiltersProps) {
  return (
    <div className="sticky top-16 md:top-20 bg-white py-4 z-20 border-b border-gray-100">
      <div className="flex items-center gap-3 w-full md:w-auto md:text-sm">
        <span className="text-md md:text-sm text-gray-600">Show</span>
        <div className="flex flex-1 md:flex-none gap-3 md:gap-2">
          {categories.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={selectedCategory === option}
              className={`flex-1 md:flex-none px-2 md:px-6 py-2 text-sm border rounded-lg md:rounded-full transition-colors cursor-pointer ${
                selectedCategory === option
                  ? "bg-black border-black text-white"
                  : "bg-white border-gray-300 text-black hover:bg-gray-50"
              }`}
              onClick={() => onCategoryChange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
