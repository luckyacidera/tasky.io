import api from "../api/api";
import type { SearchFiltersDto } from "../interfaces/task";

const EMPTY_FILTERS: SearchFiltersDto = {
  statuses: [],
  priorities: [],
  categories: [],
};

export const fetchSearchFilters = async (): Promise<SearchFiltersDto> => {
  const response = await api.get("/api/Category/filters");

  console.debug("[Filters] fetchSearchFilters:response", {
    status: response.status,
    url: response.config.url,
    success: response.data?.success,
    hasData: !!response.data?.data,
  });

  if (response.status < 200 || response.status >= 300 || !response.data?.data) {
    throw new Error("Failed to load search filters");
  }

  const data = response.data.data as Partial<SearchFiltersDto>;

  return {
    statuses: Array.isArray(data.statuses) ? data.statuses : EMPTY_FILTERS.statuses,
    priorities: Array.isArray(data.priorities) ? data.priorities : EMPTY_FILTERS.priorities,
    categories: Array.isArray(data.categories) ? data.categories : EMPTY_FILTERS.categories,
  };
};
