import axios from 'axios';

// In unified single-URL deployment, frontend and backend share the same origin,
// so relative '/api' works seamlessly across all domains (Render, custom domain, localhost).
// If an explicit VITE_API_BASE_URL is provided, normalize and use it.
const rawBase = import.meta.env.VITE_API_BASE_URL;
let API_BASE_URL = '/api';

if (rawBase && typeof rawBase === 'string' && rawBase.trim() !== '') {
  const trimmed = rawBase.trim().replace(/\/+$/, '');
  API_BASE_URL = trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor to attach JWT token
client.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle errors cleanly and guard JSON parsing
client.interceptors.response.use(
  (response) => {
    if (typeof response.data === 'string') {
      const trimmed = response.data.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          // Replace bare NaN/Infinity tokens safely if any legacy response emits them
          const sanitized = trimmed
            .replace(/:\s*NaN\b/g, ': null')
            .replace(/:\s*-?Infinity\b/g, ': null');
          response.data = JSON.parse(sanitized);
        } catch {
          // leave untouched if genuinely not JSON
        }
      }
    }
    return response;
  },
  (error) => {
    if (error.response && error.response.status === 401) {
      // If token expired, clear invalid session token
      const isAuthRoute = error.config.url.includes('/auth/login') || error.config.url.includes('/auth/register');
      if (!isAuthRoute) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
      }
    }
    return Promise.reject(error);
  }
);

export default client;
