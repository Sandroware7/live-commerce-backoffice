import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { RegisterInput, LoginInput } from './auth.schema';

const authService = new AuthService();

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as RegisterInput;
      const resultado = await authService.registrarNegocio(data);
      res.status(201).json({
        ok: true,
        mensaje: '¡Negocio registrado con éxito!',
        data: resultado,
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as LoginInput;
      const resultado = await authService.login(data);
      res.status(200).json({
        ok: true,
        mensaje: 'Sesión iniciada correctamente.',
        data: resultado,
      });
    } catch (error) {
      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const perfil = await authService.obtenerPerfil(req.user!.userId);
      res.status(200).json({
        ok: true,
        data: perfil,
      });
    } catch (error) {
      next(error);
    }
  }
}