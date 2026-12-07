import { Request, Response, NextFunction } from 'express';
import { UsersService } from './users.service';
import { CrearOperadorInput, ActualizarNegocioInput } from './users.schema';

const usersService = new UsersService();

export class UsersController {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const usuarios = await usersService.listarUsuarios(req.user!.negocioId);
      res.status(200).json({ ok: true, data: usuarios });
    } catch (error) {
      next(error);
    }
  }

  async crear(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CrearOperadorInput;
      const nuevoUsuario = await usersService.crearOperador(req.user!.negocioId, data);
      res.status(201).json({
        ok: true,
        mensaje: 'Operador creado exitosamente.',
        data: nuevoUsuario,
      });
    } catch (error) {
      next(error);
    }
  }

  async cambiarEstado(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const { activo } = req.body as { activo: boolean };
      const actualizado = await usersService.cambiarEstadoUsuario(
        req.user!.negocioId,
        req.user!.userId,
        id,
        activo
      );
      res.status(200).json({
        ok: true,
        mensaje: activo ? 'Usuario activado.' : 'Usuario desactivado.',
        data: actualizado,
      });
    } catch (error) {
      next(error);
    }
  }

  async actualizarNegocio(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as ActualizarNegocioInput;
      const negocio = await usersService.actualizarConfiguracionNegocio(req.user!.negocioId, data);
      res.status(200).json({
        ok: true,
        mensaje: 'Datos de pago y configuración actualizados.',
        data: negocio,
      });
    } catch (error) {
      next(error);
    }
  }
}