import axios from 'axios';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = configuredApiUrl?.replace(/\/+$/, '') || 'http://localhost:5105';

/** Every controller route is /api/{Controller}; use one convention across features. */
const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  if (config.url?.startsWith('/') && !config.url.startsWith('/api/')) {
    config.url = `/api${config.url}`;
  }
  return config;
});

// Keep AxiosError intact so views can show the actual API failure/status.
export default api;
