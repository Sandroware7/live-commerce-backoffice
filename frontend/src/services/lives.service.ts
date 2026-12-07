import { apiClient } from './api.client';
import { SesionLive } from '../types';

export interface CrearSesionLivePayload {
  titulo: string;
  plataforma: 'TIKTOK' | 'FACEBOOK' | 'INSTAGRAM' | 'MULTISTREAM';
  ttlMinutos?: number;
  iniciarAhora?: boolean;
}

export const livesService = {
  async listar(): Promise<SesionLive[]> {
    const res = await apiClient.get<{ ok: boolean; data: SesionLive[] }>('/lives');
    return res.data.data;
  },

  async obtenerDetalle(id: string): Promise<SesionLive> {
    const res = await apiClient.get<{ ok: boolean; data: SesionLive }>(`/lives/${id}`);
    return res.data.data;
  },

  async crear(payload: CrearSesionLivePayload): Promise<SesionLive> {
    const res = await apiClient.post<{ ok: boolean; data: SesionLive }>('/lives', payload);
    return res.data.data;
  },

  async iniciar(id: string): Promise<SesionLive> {
    const res = await apiClient.patch<{ ok: boolean; data: SesionLive }>(
      `/lives/${id}/iniciar`
    );
    return res.data.data;
  },

  async cerrarVenta(id: string): Promise<SesionLive> {
    const res = await apiClient.patch<{ ok: boolean; data: SesionLive }>(
      `/lives/${id}/cerrar-venta`
    );
    return res.data.data;
  },

  async finalizar(id: string): Promise<SesionLive> {
    const res = await apiClient.patch<{ ok: boolean; data: SesionLive }>(
      `/lives/${id}/finalizar`
    );
    return res.data.data;
  },

  async eliminar(id: string): Promise<void> {
    await apiClient.delete(`/lives/${id}`);
  },
};