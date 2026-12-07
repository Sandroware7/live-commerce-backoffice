import { EstadoDespacho, EstadoPedido, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import { GuardarDespachoInput } from './despachos.schema';

export class DespachosService {
  async listarDespachos(negocioId: string, estado?: EstadoDespacho, sesionLiveId?: string) {
    return prisma.despacho.findMany({
      where: {
        pedido: {
          negocioId,
          ...(sesionLiveId ? { sesionLiveId } : {}),
          estado: {
            notIn: [EstadoPedido.CANCELADO, EstadoPedido.VENCIDO],
          },
        },
        ...(estado ? { estado } : {}),
      },
      include: {
        pedido: {
          include: {
            cliente: true,
            sesionLive: {
              select: { id: true, titulo: true },
            },
            detalles: {
              include: {
                varianteProducto: {
                  include: { producto: true },
                },
              },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async guardarFichaDespacho(
    negocioId: string,
    pedidoId: string,
    data: GuardarDespachoInput
  ) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findFirst({
        where: { id: pedidoId, negocioId },
        include: { despacho: true },
      });

      if (!pedido) {
        throw new AppError('Pedido no encontrado.', 404);
      }

      if (
        pedido.estado === EstadoPedido.RESERVADO ||
        pedido.estado === EstadoPedido.CANCELADO ||
        pedido.estado === EstadoPedido.VENCIDO
      ) {
        throw new AppError(
          'El cliente debe registrar al menos un adelanto o pago antes de programar el envío.',
          400
        );
      }

      // Actualizar DNI y teléfono en la ficha maestra del cliente
      await tx.cliente.update({
        where: { id: pedido.clienteId },
        data: {
          nombreCompleto: data.destinatario,
          telefonoWa: data.telefono,
          ...(data.dni ? { dni: data.dni } : {}),
        },
      });

      const nuevoEstadoDespacho = data.marcarListo
        ? EstadoDespacho.LISTO_ENVIO
        : EstadoDespacho.PENDIENTE_DATOS;

      const despacho = pedido.despacho
        ? await tx.despacho.update({
            where: { id: pedido.despacho.id },
            data: {
              courier: data.courier,
              destinatario: data.destinatario,
              dni: data.dni || null,
              telefono: data.telefono,
              destinoDetalle: data.destinoDetalle,
              montoCobrar: new Prisma.Decimal(Number(pedido.saldo).toFixed(2)),
              estado: nuevoEstadoDespacho,
            },
          })
        : await tx.despacho.create({
            data: {
              pedidoId: pedido.id,
              courier: data.courier,
              destinatario: data.destinatario,
              dni: data.dni || null,
              telefono: data.telefono,
              destinoDetalle: data.destinoDetalle,
              montoCobrar: new Prisma.Decimal(Number(pedido.saldo).toFixed(2)),
              estado: nuevoEstadoDespacho,
            },
          });

      if (data.marcarListo && pedido.estado === EstadoPedido.PAGADO) {
        await tx.pedido.update({
          where: { id: pedido.id },
          data: { estado: EstadoPedido.LISTO_ENVIO },
        });
      }

      return despacho;
    });
  }

  async marcarDespachado(negocioId: string, despachoId: string) {
    return prisma.$transaction(async (tx) => {
      const despacho = await tx.despacho.findFirst({
        where: {
          id: despachoId,
          pedido: { negocioId },
        },
        include: { pedido: true },
      });

      if (!despacho) {
        throw new AppError('Ficha de despacho no encontrada.', 404);
      }

      if (despacho.estado === EstadoDespacho.PENDIENTE_DATOS) {
        throw new AppError(
          'Completa primero los datos de destino y courier antes de marcar como despachado.',
          400
        );
      }

      await tx.pedido.update({
        where: { id: despacho.pedidoId },
        data: { estado: EstadoPedido.DESPACHADO },
      });

      return tx.despacho.update({
        where: { id: despacho.id },
        data: {
          estado: EstadoDespacho.DESPACHADO,
          despachadoAt: new Date(),
        },
      });
    });
  }

  async exportarCsv(negocioId: string, sesionLiveId?: string): Promise<string> {
    const despachos = await this.listarDespachos(negocioId, undefined, sesionLiveId);

    const encabezados = [
      'Orden',
      'Sesion Live',
      'Courier',
      'Destinatario',
      'DNI',
      'Telefono',
      'Agencia / Direccion Destino',
      'Prendas',
      'Total Pedido (S/)',
      'Pagado (S/)',
      'Saldo por Cobrar (S/)',
      'Estado Envio',
    ];

    const escaparCsv = (valor: string | number | null | undefined): string => {
      const str = valor === null || valor === undefined ? '' : String(valor);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const filas = despachos.map((d) => {
      const prendasTexto = d.pedido.detalles
        .map(
          (det) =>
            `${det.varianteProducto.producto.codigoCorto} ${det.varianteProducto.producto.nombre} (${det.varianteProducto.talla}/${det.varianteProducto.color}) x${det.cantidad}`
        )
        .join(' | ');

      return [
        escaparCsv(d.pedido.codigoOrden),
        escaparCsv(d.pedido.sesionLive.titulo),
        escaparCsv(d.courier),
        escaparCsv(d.destinatario),
        escaparCsv(d.dni ?? ''),
        escaparCsv(d.telefono),
        escaparCsv(d.destinoDetalle),
        escaparCsv(prendasTexto),
        escaparCsv(Number(d.pedido.total).toFixed(2)),
        escaparCsv(Number(d.pedido.pagado).toFixed(2)),
        escaparCsv(Number(d.montoCobrar).toFixed(2)),
        escaparCsv(d.estado),
      ].join(',');
    });

    // BOM UTF-8 (\uFEFF) para que Excel en Windows reconozca tildes y ñ automáticamente
    return '\uFEFF' + [encabezados.join(','), ...filas].join('\r\n');
  }
}