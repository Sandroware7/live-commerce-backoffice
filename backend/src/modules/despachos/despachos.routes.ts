import { Router } from 'express';
import { DespachosController } from './despachos.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import { guardarDespachoSchema, despachoIdParamSchema } from './despachos.schema';

const router = Router();
const despachosController = new DespachosController();

router.use(authMiddleware);

router.get('/', (req, res, next) => despachosController.listar(req, res, next));

router.get('/exportar/csv', (req, res, next) =>
  despachosController.exportarCsv(req, res, next)
);

router.put('/pedido/:pedidoId', validate(guardarDespachoSchema), (req, res, next) =>
  despachosController.guardarFicha(req, res, next)
);

router.patch(
  '/:despachoId/despachado',
  validate(despachoIdParamSchema),
  (req, res, next) => despachosController.marcarDespachado(req, res, next)
);

export default router;