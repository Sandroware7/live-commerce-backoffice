import { Request, Response, NextFunction } from 'express';
import { LivesService } from './lives.service';
import { CrearSesionLiveInput } from './lives.schema';

const livesService = new LivesService();

export class LivesController {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesiones = await livesService.listarSesiones(req.user!.negocioId);
      res.status(200).json({ ok: true, data: sesiones });
    } catch (error) {
      next(error);
    }
  }

  async detalle(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesion = await livesService.obtenerSesionPorId(req.user!.negocioId, req.params.id);
      res.status(200).json({ ok: true, data: sesion });
    } catch (error) {
      next(error);
    }
  }

  async crear(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CrearSesionLiveInput;
      const sesion = await livesService.crearSesion(req.user!.negocioId, data);
      res.status(201).json({
        ok: true,
        mensaje:
          sesion.estado === 'EN_VIVO'
            ? '¡Transmisión iniciada! Ya puedes capturar pedidos.'
            : 'Transmisión programada.',
        data: sesion,
      });
    } catch (error) {
      next(error);
    }
  }

  async iniciar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesion = await livesService.iniciarSesion(req.user!.negocioId, req.params.id);
      res.status(200).json({
        ok: true,
        mensaje: '¡Transmisión EN VIVO!',
        data: sesion,
      });
    } catch (error) {
      next(error);
    }
  }

  async cerrarVenta(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesion = await livesService.cerrarCapturaVenta(req.user!.negocioId, req.params.id);
      res.status(200).json({
        ok: true,
        mensaje: 'Captura de ventas cerrada. Ahora gestiona los cobros pendientes.',
        data: sesion,
      });
    } catch (error) {
      next(error);
    }
  }

  async finalizar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sesion = await livesService.finalizarSesion(req.user!.negocioId, req.params.id);
      res.status(200).json({
        ok: true,
        mensaje: 'Sesión Live finalizada.',
        data: sesion,
      });
    } catch (error) {
      next(error);
    }
  }

  async eliminar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await livesService.eliminarSesion(req.user!.negocioId, req.params.id);
      res.status(200).json({
        ok: true,
        mensaje: 'Transmisión vacía eliminada.',
      });
    } catch (error) {
      next(error);
    }
  }
}