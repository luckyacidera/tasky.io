import axios from 'axios';

export const AUTH_TOKEN_KEY = 'tasky_auth_token';

const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl =
  configuredApiUrl && configuredApiUrl.length > 0
    ? configuredApiUrl.replace(/\/+$/, '')
    : 'http://localhost:5105';

const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true, 
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
  validateStatus: (status) => status < 500, 
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY);

    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    console.debug('[API] request', {
      method: config.method,
      baseURL: config.baseURL,
      url: config.url,
      withCredentials: config.withCredentials,
      hasBearerToken: !!token,
    });
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => {
    console.debug('[API] response', {
      method: response.config.method,
      url: response.config.url,
      status: response.status,
      success: response.data?.success,
    });
    return response;
  },
  (error) => {
    console.debug('[API] error', {
      method: error.config?.method,
      baseURL: error.config?.baseURL,
      url: error.config?.url,
      status: error.response?.status,
      data: error.response?.data,
    });
    return Promise.reject({
      message: 'Request failed',
      isGeneric: true,
      status: error.response?.status,
      data: error.response?.data,
    });
  }
);

export default api;
