import axios, { AxiosError } from 'axios';
import type { ErrorResponse } from '../types';

export const AUTH_TOKEN_KEY = 'iclab_access_token';
export const AUTH_USER_KEY = 'iclab_user';

const rawBaseUrl = import.meta.env.VITE_API_URL || 'http://localhost:8000';
export const API_BASE_URL = rawBaseUrl.replace(/\/+$/, '');

export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 60000, // Generous timeout to survive Render free-tier cold start
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ErrorResponse>) => {
    if (error.response?.status === 401) {
      const requestUrl = error.config?.url || '';
      if (!requestUrl.includes('/auth/login')) {
        localStorage.removeItem(AUTH_TOKEN_KEY);
        localStorage.removeItem(AUTH_USER_KEY);
        window.dispatchEvent(new CustomEvent('iclab:unauthorized'));
      }
    }
    return Promise.reject(error);
  },
);

export function extractApiError(error: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (axios.isAxiosError<ErrorResponse>(error)) {
    const apiErr = error.response?.data?.error;
    if (apiErr?.message) {
      if (Array.isArray(apiErr.details) && apiErr.details.length > 0) {
        const first = apiErr.details[0];
        return `${apiErr.message} (${first.field}: ${first.message})`;
      }
      return apiErr.message;
    }
    if (error.code === 'ECONNABORTED') {
      return 'Máy chủ phản hồi quá lâu (có thể Backend trên Render đang khởi động). Vui lòng thử lại sau vài giây.';
    }
    if (!error.response) {
      return 'Không thể kết nối tới Backend API. Vui lòng kiểm tra kết nối mạng hoặc trạng thái máy chủ.';
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
