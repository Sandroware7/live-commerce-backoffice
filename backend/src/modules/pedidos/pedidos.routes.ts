import { Router } from 'express';
import { PedidosController } from './pedidos.controller';
import { authMiddleware } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import {
  capturarPedidoSchema,
  actualizarCantidadDetalleSchema,
  pedidoIdParamSchema,
  fusionarPedidosSchema,
} from './pedidos.schema';

const router = Router();
const pedidosController = new PedidosController();

router.use(authMiddleware);

router.get('/clientes/buscar', (req, res, next) =>
  pedidosController.buscarClientes(req, res, next)
);

router.get('/sesion/:sesionLiveId', (req, res, next) =>
  pedidosController.listarPorSesion(req, res, next)
);

router.post('/capturar', validate(capturarPedidoSchema), (req, res, next) =>
  pedidosController.capturar(req, res, next)
);

router.patch(
  '/:pedidoId/detalles/:detalleId',
  validate(actualizarCantidadDetalleSchema),
  (req, res, next) => pedidosController.actualizarDetalle(req, res, next)
);

router.patch('/:pedidoId/cancelar', validate(pedidoIdParamSchema), (req, res, next) =>
  pedidosController.cancelar(req, res, next)
);

router.post('/fusionar', validate(fusionarPedidosSchema), (req, res, next) =>
  pedidosController.fusionar(req, res, next)
);

export default router;