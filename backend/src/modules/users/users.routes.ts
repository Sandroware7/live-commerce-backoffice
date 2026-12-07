import { Router } from 'express';
import { UsersController } from './users.controller';
import { authMiddleware, requireAdmin } from '../../shared/middlewares/auth.middleware';
import { validate } from '../../shared/middlewares/validate.middleware';
import {
  crearOperadorSchema,
  toggleEstadoUsuarioSchema,
  actualizarNegocioSchema,
} from './users.schema';

const router = Router();
const usersController = new UsersController();

router.use(authMiddleware);

router.get('/', (req, res, next) => usersController.listar(req, res, next));

router.post('/', requireAdmin, validate(crearOperadorSchema), (req, res, next) =>
  usersController.crear(req, res, next)
);

router.patch('/:id/estado', requireAdmin, validate(toggleEstadoUsuarioSchema), (req, res, next) =>
  usersController.cambiarEstado(req, res, next)
);

router.patch('/negocio/config', requireAdmin, validate(actualizarNegocioSchema), (req, res, next) =>
  usersController.actualizarNegocio(req, res, next)
);

export default router;