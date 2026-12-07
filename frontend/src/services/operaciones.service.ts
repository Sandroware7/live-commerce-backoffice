import { apiClient } from './api.client';
import {
  Cliente,
  CourierDespacho,
  DashboardResumen,
  Despacho,
  EstadoDespacho,
  EstadoPedido,
  LiquidacionWhatsapp,
  MetodoPago,
  Pedido,
  ReporteSesion,
  TipoPago,
} from '../types';

export interface CapturarPedidoPayload {
  sesionLiveId: string;
  varianteProductoId: string;
  cantidad: number;
  clienteId?: string;
  aliasLive?: string;
  nombreCompleto?: string;
  telefonoWa?: string;
  notas?: string;
}

export const operacionesService = {
  // Pedidos
  async listarPedidosSesion(sesionLiveId: string, estado?: EstadoPedido): Promise<Pedido[]> {
    const res = await apiClient.get<{ ok: boolean; data: Pedido[] }>(
      `/pedidos/sesion/${sesionLiveId}`,
      { params: estado ? { estado } : {} }
    );
    return res.data.data;
  },

  async buscarClientes(q: string): Promise<Cliente[]> {
    const res = await apiClient.get<{ ok: boolean; data: Cliente[] }>(
      '/pedidos/clientes/buscar',
      { params: { q } }
    );
    return res.data.data;
  },

  async capturarPedido(payload: CapturarPedidoPayload): Promise<Pedido> {
    const res = await apiClient.post<{ ok: boolean; data: Pedido }>(
      '/pedidos/capturar',
      payload
    );
    return res.data.data;
  },

  async actualizarCantidadDetalle(
    pedidoId: string,
    detalleId: string,
    nuevaCantidad: number
  ): Promise<Pedido> {
    const res = await apiClient.patch<{ ok: boolean; data: Pedido }>(
      `/pedidos/${pedidoId}/detalles/${detalleId}`,
      { nuevaCantidad }
    );
    return res.data.data;
  },

  async cancelarPedido(pedidoId: string): Promise<Pedido> {
    const res = await apiClient.patch<{ ok: boolean; data: Pedido }>(
      `/pedidos/${pedidoId}/cancelar`
    );
    return res.data.data;
  },

  async fusionarPedidos(payload: {
    pedidoPrincipalId: string;
    pedidoSecundarioId: string;
    telefonoWa?: string;
    nombreCompleto?: string;
  }): Promise<Pedido> {
    const res = await apiClient.post<{ ok: boolean; data: Pedido }>(
      '/pedidos/fusionar',
      payload
    );
    return res.data.data;
  },

  // Reservas
  async extenderReserva(pedidoId: string, minutos = 30): Promise<void> {
    await apiClient.patch(`/reservas/pedido/${pedidoId}/extender`, { minutos });
  },

  // Pagos y WhatsApp
  async registrarPago(
    pedidoId: string,
    payload: {
      tipo: TipoPago;
      metodo: MetodoPago;
      monto: number;
      referencia?: string;
      telefonoWaCliente?: string;
    }
  ): Promise<Pedido> {
    const res = await apiClient.post<{ ok: boolean; data: Pedido }>(
      `/pagos/pedido/${pedidoId}`,
      payload
    );
    return res.data.data;
  },

  async obtenerLiquidacionWhatsapp(
    pedidoId: string,
    telefonoWa?: string
  ): Promise<LiquidacionWhatsapp> {
    const res = await apiClient.get<{ ok: boolean; data: LiquidacionWhatsapp }>(
      `/pagos/pedido/${pedidoId}/whatsapp`,
      { params: telefonoWa ? { telefonoWa } : {} }
    );
    return res.data.data;
  },

  // Despachos
  async listarDespachos(estado?: EstadoDespacho, sesionLiveId?: string): Promise<Despacho[]> {
    const res = await apiClient.get<{ ok: boolean; data: Despacho[] }>('/despachos', {
      params: {
        ...(estado ? { estado } : {}),
        ...(sesionLiveId ? { sesionLiveId } : {}),
      },
    });
    return res.data.data;
  },

  async guardarFichaDespacho(
    pedidoId: string,
    payload: {
      courier: CourierDespacho;
      destinatario: string;
      dni?: string;
      telefono: string;
      destinoDetalle: string;
      marcarListo?: boolean;
    }
  ): Promise<Despacho> {
    const res = await apiClient.put<{ ok: boolean; data: Despacho }>(
      `/despachos/pedido/${pedidoId}`,
      payload
    );
    return res.data.data;
  },

  async marcarDespachado(despachoId: string): Promise<Despacho> {
    const res = await apiClient.patch<{ ok: boolean; data: Despacho }>(
      `/despachos/${despachoId}/despachado`
    );
    return res.data.data;
  },

  async descargarCsvDespachos(sesionLiveId?: string): Promise<void> {
    const res = await apiClient.get('/despachos/exportar/csv', {
      params: sesionLiveId ? { sesionLiveId } : {},
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `despachos_live_${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },

  // Reportes
  async obtenerDashboard(): Promise<DashboardResumen> {
    const res = await apiClient.get<{ ok: boolean; data: DashboardResumen }>(
      '/reportes/dashboard'
    );
    return res.data.data;
  },

  async obtenerReporteSesion(sesionLiveId: string): Promise<ReporteSesion> {
    const res = await apiClient.get<{ ok: boolean; data: ReporteSesion }>(
      `/reportes/sesion/${sesionLiveId}`
    );
    return res.data.data;
  },
};