import { useEffect, useState } from 'react';
import { fetchSearchFilters } from '../services/filterServices';
import type { SearchFiltersDto } from '../interfaces/task';

const EMPTY_FILTERS: SearchFiltersDto = {
  statuses: [],
  priorities: [],
  categories: [],
};

export default function useCategoryFilter() {
  const [filters, setFilters] = useState<SearchFiltersDto>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFilters = async () => {
      console.debug('[Filters] useCategoryFilter:load:start');
      setLoading(true);
      setError(null);

      try {
        const data = await fetchSearchFilters();
        console.debug('[Filters] useCategoryFilter:load:success', {
          statuses: data.statuses.length,
          priorities: data.priorities.length,
          categories: data.categories.length,
        });
        setFilters({
          statuses: data.statuses ?? [],
          priorities: data.priorities ?? [],
          categories: data.categories ?? [],
        });
      } catch (error) {
        console.error('[Filters] useCategoryFilter:load:error', error);
        setFilters(EMPTY_FILTERS);
        setError('Failed to load filters');
      } finally {
        setLoading(false);
      }
    };

    loadFilters();
  }, []);

  return { filters, loading, error };
}
