import axios from 'axios';

/**
 * Configured axios instance.
 * - Dev:  VITE_API_URL is empty → falls back to '' → Vite proxy handles /api/*
 * - Prod: VITE_API_URL=https://tsop-software.onrender.com → direct requests to Render
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
});

// Redirect to login if API returns 401 Unauthorized
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('tsop_token');
      if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
