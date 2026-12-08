import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('se_token') || sessionStorage.getItem('se_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(err) {
  return err?.response?.data?.message || err?.message || 'Something went wrong.';
}

export function formatPeso(value) {
  const num = Number(value || 0);
  return `₱${num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function resolveImage(url) {
  if (!url) return '/images/products/basketball.jpg';
  if (
    url.startsWith('data:') ||
    url.startsWith('http://') ||
    url.startsWith('https://') ||
    url.startsWith('/')
  ) {
    return url;
  }
  if (url.startsWith('./')) {
    return url.slice(1);
  }
  return `/${url}`;
}
