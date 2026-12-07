import { Router } from 'express';
import { CatalogoController } from './catalogo.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import {
  crearProductoSchema,
  actualizarProductoSchema,
  productoIdParamSchema,
  agregarVarianteSchema,
  ajustarStockSchema,
} from './catalogo.schema';

const router = Router();
const catalogoController = new CatalogoController();

router.use(authMiddleware);

router.get('/', (req, res, next) => catalogoController.listar(req, res, next));

router.post('/', validate(crearProductoSchema), (req, res, next) =>
  catalogoController.crear(req, res, next)
);

router.patch('/:id', validate(actualizarProductoSchema), (req, res, next) =>
  catalogoController.actualizar(req, res, next)
);

router.delete('/:id', validate(productoIdParamSchema), (req, res, next) =>
  catalogoController.eliminar(req, res, next)
);

router.post('/:productoId/variantes', validate(agregarVarianteSchema), (req, res, next) =>
  catalogoController.agregarVariante(req, res, next)
);

router.patch('/variantes/:varianteId/stock', validate(ajustarStockSchema), (req, res, next) =>
  catalogoController.ajustarStock(req, res, next)
);

export default router;