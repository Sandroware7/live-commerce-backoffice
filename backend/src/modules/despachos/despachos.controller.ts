import { Request, Response, NextFunction } from 'express';
import { EstadoDespacho } from '@prisma/client';
import { DespachosService } from './despachos.service';
import { GuardarDespachoInput } from './despachos.schema';

const despachosService = new DespachosService();

export class DespachosController {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const estado = req.query.estado as EstadoDespacho | undefined;
      const sesionLiveId =
        typeof req.query.sesionLiveId === 'string' ? req.query.sesionLiveId : undefined;
      const despachos = await despachosService.listarDespachos(
        req.user!.negocioId,
        estado,
        sesionLiveId
      );
      res.status(200).json({ ok: true, data: despachos });
    } catch (error) {
      next(error);
    }
  }

  async guardarFicha(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { pedidoId } = req.params;
      const data = req.body as GuardarDespachoInput;
      const despacho = await despachosService.guardarFichaDespacho(
        req.user!.negocioId,
        pedidoId,
        data
      );
      res.status(200).json({
        ok: true,
        mensaje: 'Datos de envío guardados.',
        data: despacho,
      });
    } catch (error) {
      next(error);
    }
  }

  async marcarDespachado(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { despachoId } = req.params;
      const despacho = await despachosService.marcarDespachado(
        req.user!.negocioId,
        despachoId
      );
      res.status(200).json({
        ok: true,
        mensaje: '¡Pedido marcado como DESPACHADO!',
        data: despacho,
      });
    } catch (error) {
      next(error);
    }
  }

  async exportarCsv(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesionLiveId =
        typeof req.query.sesionLiveId === 'string' ? req.query.sesionLiveId : undefined;
      const csvContenido = await despachosService.exportarCsv(
        req.user!.negocioId,
        sesionLiveId
      );

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="despachos_live_${new Date().toISOString().slice(0, 10)}.csv"`
      );
      res.status(200).send(csvContenido);
    } catch (error) {
      next(error);
    }
  }
}