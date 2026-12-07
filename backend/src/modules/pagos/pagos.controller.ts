import { Request, Response, NextFunction } from 'express';
import { PagosService } from './pagos.service';
import { RegistrarPagoInput } from './pagos.schema';

const pagosService = new PagosService();

export class PagosController {
  async registrar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pedidoId } = req.params;
      const data = req.body as RegistrarPagoInput;
      const pedido = await pagosService.registrarPago(req.user!.negocioId, pedidoId, data);
      res.status(201).json({
        ok: true,
        mensaje:
          Number(pedido.saldo) <= 0
            ? `¡Pago total confirmado para ${pedido.codigoOrden}!`
            : `Adelanto registrado. Saldo restante: S/ ${Number(pedido.saldo).toFixed(2)}`,
        data: pedido,
      });
    } catch (error) {
      next(error);
    }
  }

  async liquidacionWhatsapp(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pedidoId } = req.params;
      const telefonoWa =
        typeof req.query.telefonoWa === 'string' ? req.query.telefonoWa : undefined;
      const resultado = await pagosService.obtenerLiquidacionWhatsapp(
        req.user!.negocioId,
        pedidoId,
        telefonoWa
      );
      res.status(200).json({ ok: true, data: resultado });
    } catch (error) {
      next(error);
    }
  }
}