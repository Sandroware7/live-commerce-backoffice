import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { RolUsuario } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../errors/AppError';

export interface JwtUserPayload {
  userId: string;
  negocioId: string;
  rol: RolUsuario;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtUserPayload;
    }
  }
}

export const authMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No has iniciado sesión. Falta el token de autorización.', 401);
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      throw new AppError('Token de autorización inválido.', 401);
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;

    if (!decoded.userId || !decoded.negocioId || !decoded.rol) {
      throw new AppError('El token de sesión no contiene los datos requeridos.', 401);
    }

    req.user = {
      userId: decoded.userId,
      negocioId: decoded.negocioId,
      rol: decoded.rol,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      next(new AppError('Tu sesión ha expirado (12 horas). Por favor, vuelve a ingresar.', 401));
      return;
    }
    if (error instanceof jwt.JsonWebTokenError) {
      next(new AppError('Token de sesión inválido o manipulado.', 401));
      return;
    }
    next(error);
  }
};

export const requireAdmin = (req: Request, _res: Response, next: NextFunction): void => {
  if (!req.user || req.user.rol !== RolUsuario.ADMIN) {
    next(new AppError('Acceso denegado. Esta acción solo puede realizarla el administrador del negocio.', 403));
    return;
  }
  next();
};