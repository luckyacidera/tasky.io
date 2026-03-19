import useCategoryFilter from './useCategoryFilter';

export default function useCategoryNames(): Record<number, string> {
  const { filters, loading, error } = useCategoryFilter();
  const categories = filters?.categories ?? [];

  console.debug('[Filters] useCategoryNames', {
    loading,
    error,
    categoryCount: categories.length,
  });

  const categoryMap: Record<number, string> = {};
  categories.forEach(category => {
    categoryMap[category.id] = category.name;
  });

  return categoryMap;
}
