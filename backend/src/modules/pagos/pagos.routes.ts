import { Router } from 'express';
import { PagosController } from './pagos.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import { registrarPagoSchema, liquidacionWhatsappSchema } from './pagos.schema';

const router = Router();
const pagosController = new PagosController();

router.use(authMiddleware);

router.post('/pedido/:pedidoId', validate(registrarPagoSchema), (req, res, next) =>
  pagosController.registrar(req, res, next)
);

router.get(
  '/pedido/:pedidoId/whatsapp',
  validate(liquidacionWhatsappSchema),
  (req, res, next) => pagosController.liquidacionWhatsapp(req, res, next)
);

export default router;