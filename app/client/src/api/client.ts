import axios from 'axios';
import { API_BASE } from '@/config/api';

// Create axios instance with versioned API base URL
const apiClient = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Token getter function — will be set by AuthProvider
let tokenGetter: (() => Promise<string | null>) | null = null;

export function setTokenGetter(getter: () => Promise<string | null>) {
  tokenGetter = getter;
}

// Request interceptor — add Bearer token
apiClient.interceptors.request.use(async (config) => {
  // Skip auth for environment endpoint
  if (config.url?.includes('/environment')) {
    return config;
  }

  if (tokenGetter) {
    const token = await tokenGetter();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Response interceptor — handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.warn('Unauthorized — token may be expired');
    }
    return Promise.reject(error);
  }
);

export default apiClient;
