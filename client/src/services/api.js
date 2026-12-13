import axios from 'axios';

export const TOKEN_KEY = 'es_token';

/**
 * Pre-configured Axios instance.
 * - baseURL points to the Express API
 * - withCredentials sends the httpOnly auth cookie
 * - request interceptor ALSO attaches the JWT as a Bearer header when available
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Expired / invalid session on a protected call -> back to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    if (err.response?.status === 401 && !url.includes('/auth/')) {
      localStorage.removeItem(TOKEN_KEY);
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

/** Extracts a human-readable message from any Axios error. */
export const getErrorMessage = (err) =>
  err?.response?.data?.message || err?.message || 'Something went wrong';

export default api;
