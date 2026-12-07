import cron from 'node-cron';
import { ReservasService } from './reservas.service';

const reservasService = new ReservasService();

export function iniciarSchedulerReservas(): void {
  // Se ejecuta cada minuto (* * * * *)
  cron.schedule('* * * * *', async () => {
    try {
      const liberadas = await reservasService.procesarReservasExpiradas();
      if (liberadas > 0) {
        console.log(
          `[Cron Reservas] Se liberaron ${liberadas} orden(es) vencida(s) y su stock volvió a disponible.`
        );
      }
    } catch (error) {
      console.error('[Cron Reservas] Fallo en ejecución periódica:', error);
    }
  });

  console.log('[Cron Reservas] Scheduler activo: verificando expiraciones cada 60 segundos.');
}