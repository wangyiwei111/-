import axios from 'axios';
import { clearAuthStorage, getStoredToken } from '../utils/authStorage';

// 统一 axios 实例：开发环境由 Vite 代理 /api，生产环境由 Express 提供 /api
const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
});

request.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

request.interceptors.response.use(
  (response) => response.data.data,
  (error) => {
    const status = error.response?.status;
    const message =
      error.response?.data?.message ||
      (error.code === 'ECONNABORTED' ? '请求超时，请稍后重试' : '网络异常，请检查后端服务是否已启动');

    // 登录/注册接口的 401 是账号密码错误，不触发跳转
    const isLoginRequest = String(error.config?.url || '').includes('/auth/login');
    if (status === 401 && !isLoginRequest) {
      clearAuthStorage();
      if (window.location.pathname !== '/login') {
        const redirect = window.location.pathname + window.location.search;
        window.location.replace(`/login?redirect=${encodeURIComponent(redirect)}`);
      }
    }

    const wrapped = new Error(message);
    wrapped.status = status;
    return Promise.reject(wrapped);
  }
);

export default request;
