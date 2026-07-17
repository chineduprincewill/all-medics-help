import React from 'react';
import { Filter, Tag as TagIcon } from 'lucide-react';
import { LocationFilter } from './LocationFilter';
import { LocationFilter as LocationFilterType } from '../lib/locationData';

interface MarketplaceFiltersProps {
  onFilterChange: (filters: any) => void;
  onLocationChange: (location: any) => void;
  categories: string[];
  popularTags: { tag: string; count: number }[];
  priceRange: { min: number; max: number };
  selectedCategories: string[];
  selectedTags: string[];
  currentPriceRange: { min: number; max: number };
}

export const MarketplaceFilters: React.FC<MarketplaceFiltersProps> = ({
  onFilterChange,
  onLocationChange,
  categories,
  popularTags,
  priceRange,
  selectedCategories,
  selectedTags,
  currentPriceRange,
}) => {
  const allSelected = selectedCategories.length === 0;

  const handleAllCategories = () => {
    onFilterChange({ categories: [] });
  };

  const handleCategoryChange = (category: string) => {
    const next = selectedCategories.includes(category)
      ? selectedCategories.filter(c => c !== category)
      : [...selectedCategories, category];
    onFilterChange({ categories: next });
  };

  const handleTagChange = (tag: string) => {
    const next = selectedTags.includes(tag)
      ? selectedTags.filter(t => t !== tag)
      : [...selectedTags, tag];
    onFilterChange({ tags: next });
  };

  const handleMinPrice = (value: number) => {
    const safeValue = Math.min(value, currentPriceRange.max);
    onFilterChange({ priceRange: { ...currentPriceRange, min: safeValue } });
  };

  const handleMaxPrice = (value: number) => {
    const safeValue = Math.max(value, currentPriceRange.min);
    onFilterChange({ priceRange: { ...currentPriceRange, max: safeValue } });
  };

  return (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Filter className="h-4 w-4" />
          Categories
        </h3>
        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={handleAllCategories}
              className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
            />
            <span className="text-sm text-gray-700">All</span>
          </label>
          {categories.map(category => (
            <label key={category} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={selectedCategories.includes(category)}
                onChange={() => handleCategoryChange(category)}
                className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
              />
              <span className="text-sm text-gray-700">{category}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Price Range */}
      <div>
        <h3 className="text-base font-semibold text-gray-900 mb-3">Price Range</h3>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-gray-500">Min: {currentPriceRange.min.toFixed(2)}</label>
            <input
              type="range"
              min={priceRange.min}
              max={priceRange.max}
              step={(priceRange.max - priceRange.min) / 100 || 1}
              value={currentPriceRange.min}
              onChange={(e) => handleMinPrice(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-gray-500">Max: {currentPriceRange.max.toFixed(2)}</label>
            <input
              type="range"
              min={priceRange.min}
              max={priceRange.max}
              step={(priceRange.max - priceRange.min) / 100 || 1}
              value={currentPriceRange.max}
              onChange={(e) => handleMaxPrice(Number(e.target.value))}
              className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-green-600"
            />
          </div>
          <div className="flex justify-between gap-2">
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Min Price</label>
              <input
                type="number"
                value={currentPriceRange.min}
                onChange={(e) => handleMinPrice(Number(e.target.value))}
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-green-500 focus:ring-green-500 focus:outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs text-gray-500 mb-1">Max Price</label>
              <input
                type="number"
                value={currentPriceRange.max}
                onChange={(e) => handleMaxPrice(Number(e.target.value))}
                className="w-full rounded-md border border-gray-300 px-2 py-1 text-sm focus:border-green-500 focus:ring-green-500 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Popular Tags */}
      {popularTags.length > 0 && (
        <div>
          <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <TagIcon className="h-4 w-4" />
            Popular Tags
          </h3>
          <div className="space-y-2">
            {popularTags.map(({ tag, count }) => (
              <label key={tag} className="flex items-center justify-between cursor-pointer">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedTags.includes(tag)}
                    onChange={() => handleTagChange(tag)}
                    className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">{tag}</span>
                </div>
                <span className="text-xs text-gray-400">({count})</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Location Filter */}
      <LocationFilter
        onFilterChange={(filter: LocationFilterType) => onFilterChange({ location: filter })}
        onDistanceChange={(distance: number) => onFilterChange({ distance })}
        onLocationChange={onLocationChange}
      />
    </div>
  );
};
