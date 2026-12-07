import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ReservasService } from './reservas.service';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';

const router = Router();
const reservasService = new ReservasService();

const extenderSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
  }),
  body: z.object({
    minutos: z.number().int().min(10).max(180).default(30),
  }),
});

router.use(authMiddleware);

router.patch(
  '/pedido/:pedidoId/extender',
  validate(extenderSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { pedidoId } = req.params;
      const { minutos } = req.body as { minutos: number };
      const reserva = await reservasService.extenderReserva(
        req.user!.negocioId,
        pedidoId,
        minutos
      );
      res.status(200).json({
        ok: true,
        mensaje: `Reserva extendida +${minutos} minutos.`,
        data: reserva,
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;