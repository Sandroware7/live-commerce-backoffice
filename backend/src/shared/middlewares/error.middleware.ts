import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../errors/AppError';
import { env } from '../../config/env';

export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      ok: false,
      mensaje: err.message,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      res.status(409).json({
        ok: false,
        mensaje: 'Ya existe un registro con esos mismos datos únicos (código, correo o variante duplicada).',
      });
      return;
    }
    if (err.code === 'P2025') {
      res.status(404).json({
        ok: false,
        mensaje: 'El registro solicitado no existe o ya fue eliminado.',
      });
      return;
    }
  }

  console.error('Error inesperado no controlado:', err);

  res.status(500).json({
    ok: false,
    mensaje:
      env.NODE_ENV === 'development'
        ? `Error interno del servidor: ${err.message}`
        : 'Ocurrió un error interno en el servidor. Intenta nuevamente en unos segundos.',
  });
};