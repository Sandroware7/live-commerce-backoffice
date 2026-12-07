import axios, { AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('lc_token');
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ mensaje?: string; errores?: Array<{ campo: string; mensaje: string }> }>) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lc_token');
      if (
        window.location.pathname !== '/login' &&
        window.location.pathname !== '/register'
      ) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extraerMensajeError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { mensaje?: string; errores?: Array<{ campo: string; mensaje: string }> }
      | undefined;

    if (data?.errores && data.errores.length > 0) {
      return data.errores.map((e) => e.mensaje).join(' • ');
    }
    if (data?.mensaje) {
      return data.mensaje;
    }
    if (!error.response) {
      return 'No hay conexión con el servidor. Verifica que el backend esté encendido.';
    }
  }
  if (error instanceof Error) {
    return error.message;
  }
  return 'Ocurrió un error inesperado.';
}