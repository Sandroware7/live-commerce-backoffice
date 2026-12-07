import { Request, Response, NextFunction } from 'express';
import { EstadoPedido } from '@prisma/client';
import { PedidosService } from './pedidos.service';
import { CapturarPedidoInput, FusionarPedidosInput } from './pedidos.schema';

const pedidosService = new PedidosService();

export class PedidosController {
  async listarPorSesion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { sesionLiveId } = req.params;
      const estado = req.query.estado as EstadoPedido | undefined;
      const pedidos = await pedidosService.listarPedidosPorSesion(
        req.user!.negocioId,
        sesionLiveId,
        estado
      );
      res.status(200).json({ ok: true, data: pedidos });
    } catch (error) {
      next(error);
    }
  }

  async buscarClientes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const clientes = await pedidosService.buscarClientes(req.user!.negocioId, q);
      res.status(200).json({ ok: true, data: clientes });
    } catch (error) {
      next(error);
    }
  }

  async capturar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CapturarPedidoInput;
      const pedido = await pedidosService.capturarPedido(req.user!.negocioId, data);
      res.status(201).json({
        ok: true,
        mensaje: `¡Agregado a la orden ${pedido.codigoOrden}!`,
        data: pedido,
      });
    } catch (error) {
      next(error);
    }
  }

  async actualizarDetalle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pedidoId, detalleId } = req.params;
      const { nuevaCantidad } = req.body as { nuevaCantidad: number };
      const pedido = await pedidosService.actualizarCantidadDetalle(
        req.user!.negocioId,
        pedidoId,
        detalleId,
        nuevaCantidad
      );
      res.status(200).json({
        ok: true,
        mensaje: 'Cantidad actualizada.',
        data: pedido,
      });
    } catch (error) {
      next(error);
    }
  }

  async cancelar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pedidoId } = req.params;
      const pedido = await pedidosService.cancelarPedido(req.user!.negocioId, pedidoId);
      res.status(200).json({
        ok: true,
        mensaje: 'Orden anulada y stock devuelto al inventario.',
        data: pedido,
      });
    } catch (error) {
      next(error);
    }
  }

  async fusionar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as FusionarPedidosInput;
      const pedido = await pedidosService.fusionarPedidos(req.user!.negocioId, data);
      res.status(200).json({
        ok: true,
        mensaje: `Órdenes fusionadas en ${pedido.codigoOrden}.`,
        data: pedido,
      });
    } catch (error) {
      next(error);
    }
  }
}