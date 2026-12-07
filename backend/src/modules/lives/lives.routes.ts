import { Router } from 'express';
import { LivesController } from './lives.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import { crearSesionLiveSchema, sesionIdParamSchema } from './lives.schema';

const router = Router();
const livesController = new LivesController();

router.use(authMiddleware);

router.get('/', (req, res, next) => livesController.listar(req, res, next));

router.get('/:id', validate(sesionIdParamSchema), (req, res, next) =>
  livesController.detalle(req, res, next)
);

router.post('/', validate(crearSesionLiveSchema), (req, res, next) =>
  livesController.crear(req, res, next)
);

router.patch('/:id/iniciar', validate(sesionIdParamSchema), (req, res, next) =>
  livesController.iniciar(req, res, next)
);

router.patch('/:id/cerrar-venta', validate(sesionIdParamSchema), (req, res, next) =>
  livesController.cerrarVenta(req, res, next)
);

router.patch('/:id/finalizar', validate(sesionIdParamSchema), (req, res, next) =>
  livesController.finalizar(req, res, next)
);

router.delete('/:id', validate(sesionIdParamSchema), (req, res, next) =>
  livesController.eliminar(req, res, next)
);

export default router;