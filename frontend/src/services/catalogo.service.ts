import { apiClient } from './api.client';
import { Producto, VarianteProducto } from '../types';

export interface CrearProductoPayload {
  codigoCorto: string;
  nombre: string;
  precioBase: number;
  imagenUrl?: string | null;
  variantes: Array<{
    talla: string;
    color: string;
    stockDisponible: number;
  }>;
}

export const catalogoService = {
  async listar(soloActivos = false, busqueda?: string): Promise<Producto[]> {
    const res = await apiClient.get<{ ok: boolean; data: Producto[] }>('/catalogo', {
      params: {
        ...(soloActivos ? { activos: 'true' } : {}),
        ...(busqueda ? { q: busqueda } : {}),
      },
    });
    return res.data.data;
  },

  async crear(payload: CrearProductoPayload): Promise<Producto> {
    const res = await apiClient.post<{ ok: boolean; data: Producto }>('/catalogo', payload);
    return res.data.data;
  },

  async actualizar(
    id: string,
    payload: Partial<{
      codigoCorto: string;
      nombre: string;
      precioBase: number;
      imagenUrl: string | null;
      activo: boolean;
    }>
  ): Promise<Producto> {
    const res = await apiClient.patch<{ ok: boolean; data: Producto }>(
      `/catalogo/${id}`,
      payload
    );
    return res.data.data;
  },

  async eliminar(id: string): Promise<{ eliminadoFisico: boolean; mensaje: string }> {
    const res = await apiClient.delete<{
      ok: boolean;
      mensaje: string;
      data: { eliminadoFisico: boolean; mensaje: string };
    }>(`/catalogo/${id}`);
    return res.data.data;
  },

  async agregarVariante(
    productoId: string,
    payload: { talla: string; color: string; stockDisponible: number }
  ): Promise<VarianteProducto> {
    const res = await apiClient.post<{ ok: boolean; data: VarianteProducto }>(
      `/catalogo/${productoId}/variantes`,
      payload
    );
    return res.data.data;
  },

  async ajustarStock(varianteId: string, delta: number): Promise<VarianteProducto> {
    const res = await apiClient.patch<{ ok: boolean; data: VarianteProducto }>(
      `/catalogo/variantes/${varianteId}/stock`,
      { delta }
    );
    return res.data.data;
  },
};