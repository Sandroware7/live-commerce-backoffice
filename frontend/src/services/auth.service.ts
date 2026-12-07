import { apiClient } from './api.client';
import { AuthResponseData, Negocio, Usuario } from '../types';

export interface RegisterPayload {
  nombreComercial: string;
  nombreUsuario: string;
  email: string;
  password: string;
  telefonoYape?: string;
  titularYape?: string;
  ttlMinutosDefault?: number;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export const authService = {
  async register(payload: RegisterPayload): Promise<AuthResponseData> {
    const res = await apiClient.post<{ ok: boolean; data: AuthResponseData }>(
      '/auth/register',
      payload
    );
    return res.data.data;
  },

  async login(payload: LoginPayload): Promise<AuthResponseData> {
    const res = await apiClient.post<{ ok: boolean; data: AuthResponseData }>(
      '/auth/login',
      payload
    );
    return res.data.data;
  },

  async me(): Promise<{ usuario: Usuario; negocio: Negocio }> {
    const res = await apiClient.get<{
      ok: boolean;
      data: { usuario: Usuario; negocio: Negocio };
    }>('/auth/me');
    return res.data.data;
  },
};