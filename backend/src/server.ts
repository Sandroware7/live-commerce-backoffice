import app from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { iniciarSchedulerReservas } from './modules/reservas/reservas.scheduler';

async function bootstrap(): Promise<void> {
  try {
    await prisma.$connect();
    console.log('[PostgreSQL] Conexión establecida correctamente.');

    iniciarSchedulerReservas();

    app.listen(env.PORT, () => {
      console.log(`[Servidor] Live Commerce Backoffice corriendo en http://localhost:${env.PORT}`);
    });
  } catch (error) {
    console.error('Error fatal al iniciar el servidor:', error);
    process.exit(1);
  }
}

bootstrap();