import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { errorHandler } from './shared/middlewares/error.middleware';

import authRoutes from './modules/auth/auth.routes';
import usersRoutes from './modules/users/users.routes';
import catalogoRoutes from './modules/catalogo/catalogo.routes';
import livesRoutes from './modules/lives/lives.routes';
import pedidosRoutes from './modules/pedidos/pedidos.routes';
import reservasRoutes from './modules/reservas/reservas.routes';
import pagosRoutes from './modules/pagos/pagos.routes';
import despachosRoutes from './modules/despachos/despachos.routes';
import reportesRoutes from './modules/reportes/reportes.routes';

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.FRONTEND_URL,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    ok: true,
    servicio: 'Live Commerce Backoffice API',
    timestamp: new Date().toISOString(),
  });
});

// Rutas modulares
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/catalogo', catalogoRoutes);
app.use('/api/lives', livesRoutes);
app.use('/api/pedidos', pedidosRoutes);
app.use('/api/reservas', reservasRoutes);
app.use('/api/pagos', pagosRoutes);
app.use('/api/despachos', despachosRoutes);
app.use('/api/reportes', reportesRoutes);

// Manejador global de errores
app.use(errorHandler);

export default app;