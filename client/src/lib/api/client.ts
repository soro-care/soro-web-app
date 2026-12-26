import axios, { AxiosError, AxiosInstance } from 'axios';

const BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api').replace(
  /\/$/,
  '',
);

// Allow the server's bounded database connection recovery to complete.
const REQUEST_TIMEOUT_MS = 30000;

export const apiClient: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
  timeout: REQUEST_TIMEOUT_MS,
});

// ─── Token Refresh Queue ───────────────────────────────────────────────────
let isRefreshing = false;
let failedQueue: Array<{ resolve: (v: string) => void; reject: (e: unknown) => void }> = [];

function processQueue(error: unknown, token: string | null = null) {
  failedQueue.forEach((p) => (error ? p.reject(error) : p.resolve(token!)));
  failedQueue = [];
}

// ─── Request Interceptor — attach access token ────────────────────────────
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response Interceptor — handle 401 + silent token refresh ─────────────
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as typeof error.config & { _retry?: boolean };

    if (
      !original ||
      error.response?.status !== 401 ||
      original._retry ||
      /\/auth\/(login|register|register-professional|verify-otp|resend-otp|forgot-password|verify-reset-otp|reset-password|logout|refresh-token)$/.test(
        original.url || '',
      )
    ) {
      return Promise.reject(error);
    }

    original._retry = true;

    if (isRefreshing) {
      return new Promise<string>((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      }).then((token) => {
        if (original) original.headers!.Authorization = `Bearer ${token}`;
        return apiClient(original!);
      });
    }

    isRefreshing = true;

    try {
      const refreshToken =
        typeof window !== 'undefined' ? localStorage.getItem('refreshToken') : null;

      if (!refreshToken) throw new Error('No refresh token available');

      const { data } = await axios.post(
        `${BASE_URL}/auth/refresh-token`,
        {},
        {
          headers: { Authorization: `Bearer ${refreshToken}` },
          withCredentials: true,
          timeout: REQUEST_TIMEOUT_MS,
        },
      );

      const { accessToken } = data;
      if (typeof accessToken !== 'string' || !accessToken)
        throw new Error('Invalid refresh response');
      localStorage.setItem('accessToken', accessToken);
      original!.headers!.Authorization = `Bearer ${accessToken}`;

      processQueue(null, accessToken);
      return apiClient(original!);
    } catch (refreshError) {
      processQueue(refreshError, null);

      // A temporary network/database outage must not erase a valid session.
      if (
        axios.isAxiosError(refreshError) &&
        (!refreshError.response ||
          refreshError.response.status >= 500 ||
          refreshError.response.status === 429)
      ) {
        return Promise.reject(refreshError);
      }

      if (typeof window !== 'undefined') {
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('soro-auth');
        // Clear auth indicator cookie
        document.cookie = 'soro_auth=; path=/; max-age=0';
        // Clear the module-level query cache and all private UI by doing a full navigation.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/login');
      }

      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
