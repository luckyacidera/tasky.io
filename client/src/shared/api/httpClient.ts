import axios, { AxiosError } from 'axios';
import { env } from '../config/env';

export interface ApiError {
  message: string;
  status?: number;
  data?: unknown;
}

export const httpClient = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const apiError: ApiError = {
      message: 'Request failed',
      status: error.response?.status,
      data: error.response?.data,
    };

    return Promise.reject(apiError);
  },
);
