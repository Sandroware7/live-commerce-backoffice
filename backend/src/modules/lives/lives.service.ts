import { EstadoSesionLive } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import { CrearSesionLiveInput } from './lives.schema';

export class LivesService {
  async listarSesiones(negocioId: string) {
    return prisma.sesionLive.findMany({
      where: { negocioId },
      include: {
        _count: {
          select: { pedidos: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async obtenerSesionPorId(negocioId: string, sesionId: string) {
    const sesion = await prisma.sesionLive.findFirst({
      where: { id: sesionId, negocioId },
      include: {
        negocio: {
          select: {
            nombreComercial: true,
            telefonoYape: true,
            titularYape: true,
          },
        },
        _count: {
          select: { pedidos: true },
        },
      },
    });

    if (!sesion) {
      throw new AppError('Transmisión en vivo no encontrada.', 404);
    }

    return sesion;
  }

  async crearSesion(negocioId: string, data: CrearSesionLiveInput) {
    const negocio = await prisma.negocio.findUnique({
      where: { id: negocioId },
    });

    if (!negocio) {
      throw new AppError('Negocio no encontrado.', 404);
    }

    if (data.iniciarAhora) {
      const yaEnVivo = await prisma.sesionLive.findFirst({
        where: {
          negocioId,
          estado: EstadoSesionLive.EN_VIVO,
        },
      });

      if (yaEnVivo) {
        throw new AppError(
          `Ya tienes una transmisión EN VIVO ("${yaEnVivo.titulo}"). Ciérrala antes de iniciar otra.`,
          409
        );
      }
    }

    return prisma.sesionLive.create({
      data: {
        negocioId,
        titulo: data.titulo,
        plataforma: data.plataforma,
        ttlMinutos: data.ttlMinutos ?? negocio.ttlMinutosDefault,
        estado: data.iniciarAhora ? EstadoSesionLive.EN_VIVO : EstadoSesionLive.PROGRAMADA,
        iniciadaAt: data.iniciarAhora ? new Date() : null,
      },
    });
  }

  async iniciarSesion(negocioId: string, sesionId: string) {
    const sesion = await this.obtenerSesionPorId(negocioId, sesionId);

    if (sesion.estado !== EstadoSesionLive.PROGRAMADA) {
      throw new AppError('Solo se pueden iniciar transmisiones en estado PROGRAMADA.', 400);
    }

    const otraEnVivo = await prisma.sesionLive.findFirst({
      where: { negocioId, estado: EstadoSesionLive.EN_VIVO },
    });

    if (otraEnVivo) {
      throw new AppError(
        `Ya tienes "${otraEnVivo.titulo}" EN VIVO. Cierra esa transmisión primero.`,
        409
      );
    }

    return prisma.sesionLive.update({
      where: { id: sesionId },
      data: {
        estado: EstadoSesionLive.EN_VIVO,
        iniciadaAt: new Date(),
      },
    });
  }

  async cerrarCapturaVenta(negocioId: string, sesionId: string) {
    const sesion = await this.obtenerSesionPorId(negocioId, sesionId);

    if (sesion.estado !== EstadoSesionLive.EN_VIVO) {
      throw new AppError('La transmisión no está EN VIVO actualmente.', 400);
    }

    return prisma.sesionLive.update({
      where: { id: sesionId },
      data: {
        estado: EstadoSesionLive.CERRADA_VENTA,
        cerradaAt: new Date(),
      },
    });
  }

  async finalizarSesion(negocioId: string, sesionId: string) {
    const sesion = await this.obtenerSesionPorId(negocioId, sesionId);

    if (sesion.estado === EstadoSesionLive.FINALIZADA) {
      throw new AppError('Esta sesión ya fue finalizada anteriormente.', 400);
    }

    return prisma.sesionLive.update({
      where: { id: sesionId },
      data: {
        estado: EstadoSesionLive.FINALIZADA,
        cerradaAt: sesion.cerradaAt ?? new Date(),
      },
    });
  }
  
  async eliminarSesion(negocioId: string, sesionId: string) {
    const sesion = await this.obtenerSesionPorId(negocioId, sesionId);

    if (sesion.estado === EstadoSesionLive.EN_VIVO) {
      throw new AppError(
        'No puedes eliminar una transmisión que está EN VIVO. Ciérrala primero.',
        400
      );
    }

    const totalPedidos = await prisma.pedido.count({
      where: { sesionLiveId: sesionId },
    });

    if (totalPedidos > 0) {
      throw new AppError(
        `No se puede eliminar esta transmisión porque tiene ${totalPedidos} orden(es) registrada(s). Usa "Finalizar" para archivarla.`,
        400
      );
    }

    await prisma.sesionLive.delete({
      where: { id: sesionId },
    });

    return { eliminado: true };
  }

}