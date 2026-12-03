import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const normalizeApiBaseUrl = (raw?: string): string => {
  const cleaned = (raw || 'http://localhost:5000/api').trim().replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
};

const API_BASE_URL =
  typeof window !== 'undefined'
    ? '/backend-api'
    : normalizeApiBaseUrl(process.env.NEXT_PUBLIC_API_URL);

let inMemoryCsrfToken: string | null = null;
let onUnauthorizedCallback: ((code?: string) => void) | null = null;

export const setInMemoryCsrfToken = (token: string | null) => {
  inMemoryCsrfToken = token;
};

export const registerAuthFailureHandler = (handler: (code?: string) => void) => {
  onUnauthorizedCallback = handler;
};

const getCookieValue = (name: string): string | null => {
  if (typeof document === 'undefined') return null;
  const match = document.cookie
    .split('; ')
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split('=')[1]) : null;
};

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const method = (config.method || 'get').toUpperCase();
  const isMutating = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  if (isMutating) {
    const csrfToken = getCookieValue('sugarflow_csrf') || inMemoryCsrfToken;
    if (csrfToken) {
      config.headers.set('X-CSRF-Token', csrfToken);
    }
  }

  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ code?: string; message?: string }>) => {
    const status = error.response?.status;
    const code = error.response?.data?.code;
    const requestUrl = error.config?.url || '';

    const isLoginRequest =
      requestUrl.includes('/auth/admin/login') || requestUrl.includes('/auth/employee/login');

    if (
      !isLoginRequest &&
      (status === 401 ||
        code === 'ACCOUNT_INACTIVE' ||
        code === 'SESSION_EXPIRED' ||
        code === 'SESSION_INVALIDATED')
    ) {
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback(code);
      }
    }

    return Promise.reject(error);
  }
);

export const extractApiError = (
  error: unknown,
  fallbackMessage = 'Something went wrong. Please try again.'
): { message: string; code?: string } => {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; code?: string } | undefined;
    if (data?.message) {
      return { message: data.message, code: data.code };
    }
    if (error.code === 'ERR_NETWORK') {
      return {
        message: 'Unable to reach SugarFlow API server. Please ensure the backend is running.',
        code: 'NETWORK_ERROR',
      };
    }
  }
  return { message: fallbackMessage };
};
