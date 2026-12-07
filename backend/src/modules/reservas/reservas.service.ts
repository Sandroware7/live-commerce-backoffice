import { EstadoPedido, EstadoReserva } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';

export class ReservasService {
  // Ejecutado cada 60 segundos por node-cron (RN-03)
  async procesarReservasExpiradas(): Promise<number> {
    const ahora = new Date();

    const reservasVencidas = await prisma.reserva.findMany({
      where: {
        estado: EstadoReserva.ACTIVA,
        expiraAt: { lte: ahora },
      },
      include: {
        pedido: {
          include: {
            detalles: true,
          },
        },
      },
    });

    let liberadas = 0;

    for (const reserva of reservasVencidas) {
      try {
        await prisma.$transaction(async (tx) => {
          const pedidoActual = await tx.pedido.findUnique({
            where: { id: reserva.pedidoId },
          });

          if (!pedidoActual) return;

          // Si ya registró adelanto o pago, confirmar reserva y no expirar (RN-04)
          if (Number(pedidoActual.pagado) > 0) {
            await tx.reserva.update({
              where: { id: reserva.id },
              data: { estado: EstadoReserva.CONFIRMADA_PAGO },
            });
            return;
          }

          if (pedidoActual.estado !== EstadoPedido.RESERVADO) {
            await tx.reserva.update({
              where: { id: reserva.id },
              data: { estado: EstadoReserva.EXPIRADA },
            });
            return;
          }

          // Devolver stockReservado -> stockDisponible
          for (const det of reserva.pedido.detalles) {
            await tx.varianteProducto.update({
              where: { id: det.varianteProductoId },
              data: {
                stockReservado: { decrement: det.cantidad },
                stockDisponible: { increment: det.cantidad },
              },
            });
          }

          await tx.reserva.update({
            where: { id: reserva.id },
            data: { estado: EstadoReserva.EXPIRADA },
          });

          await tx.pedido.update({
            where: { id: pedidoActual.id },
            data: {
              estado: EstadoPedido.VENCIDO,
              saldo: 0,
            },
          });

          // Incrementar contador de vencidos del cliente para reputación
          await tx.cliente.update({
            where: { id: pedidoActual.clienteId },
            data: {
              reputacionVencidos: { increment: 1 },
            },
          });

          liberadas++;
        });
      } catch (err) {
        console.error(`Error liberando reserva ${reserva.id}:`, err);
      }
    }

    return liberadas;
  }

  async extenderReserva(negocioId: string, pedidoId: string, minutosExtra = 30) {
    const pedido = await prisma.pedido.findFirst({
      where: { id: pedidoId, negocioId },
      include: { reserva: true },
    });

    if (!pedido || !pedido.reserva) {
      throw new AppError('No se encontró una reserva activa para esta orden.', 404);
    }

    if (pedido.reserva.estado !== EstadoReserva.ACTIVA) {
      throw new AppError('Solo se puede extender el tiempo de reservas activas pendientes de pago.', 400);
    }

    const baseTiempo =
      pedido.reserva.expiraAt > new Date() ? pedido.reserva.expiraAt : new Date();
    const nuevaExpiracion = new Date(baseTiempo.getTime() + minutosExtra * 60 * 1000);

    return prisma.reserva.update({
      where: { id: pedido.reserva.id },
      data: {
        expiraAt: nuevaExpiracion,
        extensiones: { increment: 1 },
      },
    });
  }
}