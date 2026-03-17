import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';
console.log('[axios] Initializing with baseURL:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const fullUrl = `${config.baseURL || ''}${config.url || ''}`;
  console.log('[axios] Request interceptor, URL:', fullUrl, 'method:', config.method);
  
  if (typeof window !== 'undefined') {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
        console.log('[axios] Token added to request, method:', config.method);
      } else {
        console.log('[axios] No token found in localStorage');
      }
    } catch (error) {
      console.error('[axios] Error reading token from localStorage:', error);
    }
  }
  return config;
}, (error) => {
  console.error('[axios] Request interceptor error:', error);
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => {
    console.log('[axios] Response received:', response.status, response.config.url);
    return response;
  },
  (error) => {
    console.error('[axios] Response error:', error.message);
    console.error('[axios] Error config:', error.config?.url);
    console.error('[axios] Error response status:', error.response?.status);
    console.error('[axios] Error response data:', error.response?.data);
    
    if (error.code === 'ECONNABORTED') {
      console.error('[axios] Request timeout - no response received');
    }
    if (error.code === 'ERR_NETWORK') {
      console.error('[axios] Network error - check if backend is running');
    }
    
    if (error.response?.status === 401) {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
