import { httpClient } from '../../shared/api/httpClient';
import type { Task } from '../../interfaces/task';

export interface PaginatedResponse<T> {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  items: T[];
}

export const taskApi = {
  async getTasks(): Promise<PaginatedResponse<Task>> {
    const response = await httpClient.get('/TaskItem');
    return response.data.data as PaginatedResponse<Task>;
  },
};
