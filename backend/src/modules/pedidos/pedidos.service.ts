import {
  EstadoDespacho,
  EstadoPedido,
  EstadoReserva,
  EstadoSesionLive,
  Prisma,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import { CapturarPedidoInput, FusionarPedidosInput } from './pedidos.schema';

interface VarianteLockedRow {
  id: string;
  productoId: string;
  stockDisponible: number;
  stockReservado: number;
  stockVendido: number;
}

export class PedidosService {
  async listarPedidosPorSesion(negocioId: string, sesionLiveId: string, estado?: EstadoPedido) {
    return prisma.pedido.findMany({
      where: {
        negocioId,
        sesionLiveId,
        ...(estado ? { estado } : {}),
      },
      include: {
        cliente: true,
        detalles: {
          include: {
            varianteProducto: {
              include: {
                producto: {
                  select: {
                    id: true,
                    codigoCorto: true,
                    nombre: true,
                    precioBase: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
        reserva: true,
        pagos: {
          orderBy: { createdAt: 'asc' },
        },
        despacho: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async buscarClientes(negocioId: string, query: string) {
    const termino = query.trim();
    if (!termino) {
      return prisma.cliente.findMany({
        where: { negocioId },
        orderBy: { updatedAt: 'desc' },
        take: 15,
      });
    }

    return prisma.cliente.findMany({
      where: {
        negocioId,
        OR: [
          { aliasLive: { contains: termino, mode: 'insensitive' } },
          { nombreCompleto: { contains: termino, mode: 'insensitive' } },
          { telefonoWa: { contains: termino } },
          { aliasSecundarios: { has: termino } },
        ],
      },
      orderBy: { updatedAt: 'desc' },
      take: 20,
    });
  }

  async capturarPedido(negocioId: string, data: CapturarPedidoInput) {
    if (!data.clienteId && !data.aliasLive && !data.nombreCompleto && !data.telefonoWa) {
      throw new AppError(
        'Debes seleccionar un cliente o ingresar al menos un alias de Live o nombre.',
        400
      );
    }

    return prisma.$transaction(async (tx) => {
      // 1. Verificar sesión Live
      const sesion = await tx.sesionLive.findFirst({
        where: { id: data.sesionLiveId, negocioId },
      });

      if (!sesion) {
        throw new AppError('La sesión Live indicada no existe.', 404);
      }

      if (
        sesion.estado !== EstadoSesionLive.EN_VIVO &&
        sesion.estado !== EstadoSesionLive.CERRADA_VENTA
    ) {
        throw new AppError(
          'No se pueden capturar pedidos porque esta transmisión no está EN VIVO.',
          400
        );
      }

      // 2. Bloqueo pesimista (SELECT ... FOR UPDATE) sobre la variante (RN-02)
      const variantesLocked = await tx.$queryRaw<VarianteLockedRow[]>`
        SELECT "id", "productoId", "stockDisponible", "stockReservado", "stockVendido"
        FROM "VarianteProducto"
        WHERE "id" = ${data.varianteProductoId}
        FOR UPDATE
      `;

      const variante = variantesLocked[0];
      if (!variante) {
        throw new AppError('La variante de producto seleccionada no existe.', 404);
      }

      const producto = await tx.producto.findFirst({
        where: { id: variante.productoId, negocioId },
      });

      if (!producto || !producto.activo) {
        throw new AppError('El producto no está activo o no pertenece a tu catálogo.', 400);
      }

      if (variante.stockDisponible < data.cantidad) {
        throw new AppError(
          `Stock insuficiente para [${producto.codigoCorto}]. Disponible: ${variante.stockDisponible}, solicitado: ${data.cantidad}.`,
          409
        );
      }

      // 3. Resolver o crear Cliente
      let clienteId = data.clienteId;

      if (clienteId) {
        const clienteExistente = await tx.cliente.findFirst({
          where: { id: clienteId, negocioId },
        });
        if (!clienteExistente) {
          throw new AppError('El cliente seleccionado no existe.', 404);
        }
        if (data.telefonoWa && !clienteExistente.telefonoWa) {
          await tx.cliente.update({
            where: { id: clienteId },
            data: { telefonoWa: data.telefonoWa },
          });
        }
      } else {
        const aliasNormalizado = data.aliasLive?.trim() || null;
        const telNormalizado = data.telefonoWa?.trim() || null;

        const clienteEncontrado = await tx.cliente.findFirst({
          where: {
            negocioId,
            OR: [
              ...(aliasNormalizado
                ? [{ aliasLive: { equals: aliasNormalizado, mode: 'insensitive' as const } }]
                : []),
              ...(telNormalizado ? [{ telefonoWa: telNormalizado }] : []),
            ],
          },
        });

        if (clienteEncontrado) {
          clienteId = clienteEncontrado.id;
        } else {
          const nuevoCliente = await tx.cliente.create({
            data: {
              negocioId,
              nombreCompleto:
                data.nombreCompleto?.trim() || aliasNormalizado || `Cliente ${telNormalizado}`,
              aliasLive: aliasNormalizado,
              telefonoWa: telNormalizado,
            },
          });
          clienteId = nuevoCliente.id;
        }
      }

      // 4. Descontar stockDisponible y aumentar stockReservado
      await tx.varianteProducto.update({
        where: { id: variante.id },
        data: {
          stockDisponible: { decrement: data.cantidad },
          stockReservado: { increment: data.cantidad },
        },
      });

      // 5. Consolidación Dinámica por Sesión (RN-01): buscar orden abierta del cliente
      const ordenAbierta = await tx.pedido.findFirst({
        where: {
          negocioId,
          sesionLiveId: data.sesionLiveId,
          clienteId,
          estado: {
            in: [EstadoPedido.RESERVADO, EstadoPedido.CON_ADELANTO],
          },
        },
        include: {
          detalles: true,
          reserva: true,
        },
      });

      const precioUnitario = Number(producto.precioBase);
      const montoNuevoItem = precioUnitario * data.cantidad;

      let pedidoFinalId: string;

      if (ordenAbierta) {
        // Anexar o incrementar ítem existente
        const detalleExistente = ordenAbierta.detalles.find(
          (d) => d.varianteProductoId === variante.id
        );

        if (detalleExistente) {
          const nuevaCantidad = detalleExistente.cantidad + data.cantidad;
          const nuevoSubtotal = Number(detalleExistente.precioUnitario) * nuevaCantidad;

          await tx.detallePedido.update({
            where: { id: detalleExistente.id },
            data: {
              cantidad: nuevaCantidad,
              subtotal: new Prisma.Decimal(nuevoSubtotal.toFixed(2)),
            },
          });
        } else {
          await tx.detallePedido.create({
            data: {
              pedidoId: ordenAbierta.id,
              varianteProductoId: variante.id,
              cantidad: data.cantidad,
              precioUnitario: new Prisma.Decimal(precioUnitario.toFixed(2)),
              subtotal: new Prisma.Decimal(montoNuevoItem.toFixed(2)),
            },
          });
        }

        const nuevoTotal = Number(ordenAbierta.total) + montoNuevoItem;
        const nuevoSaldo = Math.max(0, nuevoTotal - Number(ordenAbierta.pagado));

        await tx.pedido.update({
          where: { id: ordenAbierta.id },
          data: {
            total: new Prisma.Decimal(nuevoTotal.toFixed(2)),
            saldo: new Prisma.Decimal(nuevoSaldo.toFixed(2)),
            ...(data.notas ? { notas: data.notas } : {}),
          },
        });

        // Renovar TTL de reserva si sigue activa sin pago
        if (ordenAbierta.reserva && ordenAbierta.reserva.estado === EstadoReserva.ACTIVA) {
          const nuevaExpiracion = new Date(Date.now() + sesion.ttlMinutos * 60 * 1000);
          await tx.reserva.update({
            where: { id: ordenAbierta.reserva.id },
            data: { expiraAt: nuevaExpiracion },
          });
        }

        pedidoFinalId = ordenAbierta.id;
      } else {
        // Crear nueva orden con código correlativo en la sesión (#L-01, #L-02...)
        const conteoPedidosSesion = await tx.pedido.count({
          where: { sesionLiveId: data.sesionLiveId },
        });
        const correlativo = String(conteoPedidosSesion + 1).padStart(2, '0');
        const codigoOrden = `#L-${correlativo}`;
        const expiraAt = new Date(Date.now() + sesion.ttlMinutos * 60 * 1000);

        const nuevoPedido = await tx.pedido.create({
          data: {
            negocioId,
            sesionLiveId: data.sesionLiveId,
            clienteId,
            codigoOrden,
            estado: EstadoPedido.RESERVADO,
            total: new Prisma.Decimal(montoNuevoItem.toFixed(2)),
            pagado: new Prisma.Decimal(0),
            saldo: new Prisma.Decimal(montoNuevoItem.toFixed(2)),
            notas: data.notas || null,
            detalles: {
              create: {
                varianteProductoId: variante.id,
                cantidad: data.cantidad,
                precioUnitario: new Prisma.Decimal(precioUnitario.toFixed(2)),
                subtotal: new Prisma.Decimal(montoNuevoItem.toFixed(2)),
              },
            },
            reserva: {
              create: {
                expiraAt,
                estado: EstadoReserva.ACTIVA,
              },
            },
          },
        });

        pedidoFinalId = nuevoPedido.id;
      }

      return tx.pedido.findUniqueOrThrow({
        where: { id: pedidoFinalId },
        include: {
          cliente: true,
          detalles: {
            include: {
              varianteProducto: {
                include: { producto: true },
              },
            },
          },
          reserva: true,
          pagos: true,
        },
      });
    });
  }

  async actualizarCantidadDetalle(
    negocioId: string,
    pedidoId: string,
    detalleId: string,
    nuevaCantidad: number
  ) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findFirst({
        where: { id: pedidoId, negocioId },
        include: { detalles: true, reserva: true },
      });

      if (!pedido) {
        throw new AppError('Pedido no encontrado.', 404);
      }

      if (
        pedido.estado !== EstadoPedido.RESERVADO &&
        pedido.estado !== EstadoPedido.CON_ADELANTO
      ) {
        throw new AppError(
          'Solo se pueden modificar prendas de órdenes en estado RESERVADO o CON_ADELANTO.',
          400
        );
      }

      const detalle = pedido.detalles.find((d) => d.id === detalleId);
      if (!detalle) {
        throw new AppError('El ítem indicado no pertenece a esta orden.', 404);
      }

      const delta = nuevaCantidad - detalle.cantidad;

      if (delta > 0) {
        const variantesLocked = await tx.$queryRaw<VarianteLockedRow[]>`
          SELECT "id", "productoId", "stockDisponible", "stockReservado", "stockVendido"
          FROM "VarianteProducto"
          WHERE "id" = ${detalle.varianteProductoId}
          FOR UPDATE
        `;
        const variante = variantesLocked[0];
        if (!variante || variante.stockDisponible < delta) {
          throw new AppError(
            `No hay suficiente stock disponible para aumentar ${delta} unidades más.`,
            409
          );
        }

        await tx.varianteProducto.update({
          where: { id: variante.id },
          data: {
            stockDisponible: { decrement: delta },
            stockReservado: { increment: delta },
          },
        });
      } else if (delta < 0) {
        const liberar = Math.abs(delta);
        await tx.varianteProducto.update({
          where: { id: detalle.varianteProductoId },
          data: {
            stockReservado: { decrement: liberar },
            stockDisponible: { increment: liberar },
          },
        });
      }

      if (nuevaCantidad === 0) {
        await tx.detallePedido.delete({ where: { id: detalle.id } });
      } else {
        const nuevoSubtotal = Number(detalle.precioUnitario) * nuevaCantidad;
        await tx.detallePedido.update({
          where: { id: detalle.id },
          data: {
            cantidad: nuevaCantidad,
            subtotal: new Prisma.Decimal(nuevoSubtotal.toFixed(2)),
          },
        });
      }

      // Recalcular totales
      const detallesRestantes = await tx.detallePedido.findMany({
        where: { pedidoId: pedido.id },
      });

      if (detallesRestantes.length === 0) {
        if (Number(pedido.pagado) > 0) {
          throw new AppError(
            'No puedes dejar una orden vacía si ya tiene un adelanto registrado. Anúlala o deja al menos 1 prenda.',
            400
          );
        }

        if (pedido.reserva) {
          await tx.reserva.update({
            where: { id: pedido.reserva.id },
            data: { estado: EstadoReserva.CANCELADA },
          });
        }

        return tx.pedido.update({
          where: { id: pedido.id },
          data: {
            estado: EstadoPedido.CANCELADO,
            total: new Prisma.Decimal(0),
            saldo: new Prisma.Decimal(0),
          },
          include: { cliente: true, detalles: true, reserva: true },
        });
      }

      const nuevoTotal = detallesRestantes.reduce((acc, item) => acc + Number(item.subtotal), 0);
      const pagadoActual = Number(pedido.pagado);
      const nuevoSaldo = Math.max(0, nuevoTotal - pagadoActual);
      const nuevoEstado =
        nuevoSaldo === 0 && pagadoActual > 0
          ? EstadoPedido.PAGADO
          : pagadoActual > 0
          ? EstadoPedido.CON_ADELANTO
          : EstadoPedido.RESERVADO;

      return tx.pedido.update({
        where: { id: pedido.id },
        data: {
          total: new Prisma.Decimal(nuevoTotal.toFixed(2)),
          saldo: new Prisma.Decimal(nuevoSaldo.toFixed(2)),
          estado: nuevoEstado,
        },
        include: {
          cliente: true,
          detalles: {
            include: { varianteProducto: { include: { producto: true } } },
          },
          reserva: true,
          pagos: true,
        },
      });
    });
  }

  async cancelarPedido(negocioId: string, pedidoId: string) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findFirst({
        where: { id: pedidoId, negocioId },
        include: { detalles: true, reserva: true },
      });

      if (!pedido) {
        throw new AppError('Pedido no encontrado.', 404);
      }

      if (
        pedido.estado === EstadoPedido.CANCELADO ||
        pedido.estado === EstadoPedido.VENCIDO ||
        pedido.estado === EstadoPedido.DESPACHADO
      ) {
        throw new AppError(`No se puede cancelar un pedido en estado ${pedido.estado}.`, 400);
      }

      // Devolver stock según estado
      for (const det of pedido.detalles) {
        if (
          pedido.estado === EstadoPedido.PAGADO ||
          pedido.estado === EstadoPedido.LISTO_ENVIO
        ) {
          await tx.varianteProducto.update({
            where: { id: det.varianteProductoId },
            data: {
              stockVendido: { decrement: det.cantidad },
              stockDisponible: { increment: det.cantidad },
            },
          });
        } else {
          await tx.varianteProducto.update({
            where: { id: det.varianteProductoId },
            data: {
              stockReservado: { decrement: det.cantidad },
              stockDisponible: { increment: det.cantidad },
            },
          });
        }
      }

      if (pedido.reserva) {
        await tx.reserva.update({
          where: { id: pedido.reserva.id },
          data: { estado: EstadoReserva.CANCELADA },
        });
      }

      return tx.pedido.update({
        where: { id: pedido.id },
        data: {
          estado: EstadoPedido.CANCELADO,
          saldo: new Prisma.Decimal(0),
        },
      });
    });
  }

  // Fusión de Identidades (RN-06): une orden secundaria dentro de la orden principal
  async fusionarPedidos(negocioId: string, data: FusionarPedidosInput) {
    if (data.pedidoPrincipalId === data.pedidoSecundarioId) {
      throw new AppError('Debes seleccionar dos órdenes diferentes para fusionar.', 400);
    }

    return prisma.$transaction(async (tx) => {
      const principal = await tx.pedido.findFirst({
        where: { id: data.pedidoPrincipalId, negocioId },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
          reserva: true,
        },
      });

      const secundario = await tx.pedido.findFirst({
        where: { id: data.pedidoSecundarioId, negocioId },
        include: {
          cliente: true,
          detalles: true,
          pagos: true,
          reserva: true,
        },
      });

      if (!principal || !secundario) {
        throw new AppError('Una o ambas órdenes no existen.', 404);
      }

      if (principal.sesionLiveId !== secundario.sesionLiveId) {
        throw new AppError('Solo puedes fusionar órdenes de la misma sesión Live.', 400);
      }

      const estadosAbiertos: EstadoPedido[] = [
        EstadoPedido.RESERVADO,
        EstadoPedido.CON_ADELANTO,
      ];

      if (
        !estadosAbiertos.includes(principal.estado) ||
        !estadosAbiertos.includes(secundario.estado)
      ) {
        throw new AppError(
          'Solo se pueden fusionar órdenes abiertas (RESERVADO o CON_ADELANTO).',
          400
        );
      }

      // 1. Migrar detalles sin duplicar descuentos de stock
      for (const detSec of secundario.detalles) {
        const detExistente = principal.detalles.find(
          (d) => d.varianteProductoId === detSec.varianteProductoId
        );

        if (detExistente) {
          const nuevaCantidad = detExistente.cantidad + detSec.cantidad;
          const nuevoSubtotal = Number(detExistente.precioUnitario) * nuevaCantidad;

          await tx.detallePedido.update({
            where: { id: detExistente.id },
            data: {
              cantidad: nuevaCantidad,
              subtotal: new Prisma.Decimal(nuevoSubtotal.toFixed(2)),
            },
          });

          await tx.detallePedido.delete({
            where: { id: detSec.id },
          });
        } else {
          await tx.detallePedido.update({
            where: { id: detSec.id },
            data: { pedidoId: principal.id },
          });
        }
      }

      // 2. Migrar pagos
      if (secundario.pagos.length > 0) {
        await tx.pago.updateMany({
          where: { pedidoId: secundario.id },
          data: { pedidoId: principal.id },
        });
      }

      // 3. Guardar alias secundario en el cliente principal para futuras transmisiones
      const aliasSecundario = secundario.cliente.aliasLive;
      const nuevosAliasSecundarios = new Set(principal.cliente.aliasSecundarios);
      if (aliasSecundario && aliasSecundario !== principal.cliente.aliasLive) {
        nuevosAliasSecundarios.add(aliasSecundario);
      }

      await tx.cliente.update({
        where: { id: principal.clienteId },
        data: {
          aliasSecundarios: Array.from(nuevosAliasSecundarios),
          ...(data.telefonoWa ? { telefonoWa: data.telefonoWa } : {}),
          ...(data.nombreCompleto ? { nombreCompleto: data.nombreCompleto } : {}),
        },
      });

      // 4. Recalcular totales de la orden principal
      const detallesConsolidados = await tx.detallePedido.findMany({
        where: { pedidoId: principal.id },
      });
      const pagosConsolidados = await tx.pago.findMany({
        where: { pedidoId: principal.id },
      });

      const totalConsolidado = detallesConsolidados.reduce(
        (acc, d) => acc + Number(d.subtotal),
        0
      );
      const pagadoConsolidado = pagosConsolidados.reduce(
        (acc, p) => acc + Number(p.monto),
        0
      );
      const saldoConsolidado = Math.max(0, totalConsolidado - pagadoConsolidado);

      const estadoConsolidado =
        saldoConsolidado === 0 && pagadoConsolidado > 0
          ? EstadoPedido.PAGADO
          : pagadoConsolidado > 0
          ? EstadoPedido.CON_ADELANTO
          : EstadoPedido.RESERVADO;

      // 5. Si hay pago consolidado, pasar stockReservado a stockVendido
      if (pagadoConsolidado > 0 && Number(principal.pagado) === 0) {
        for (const det of detallesConsolidados) {
          await tx.varianteProducto.update({
            where: { id: det.varianteProductoId },
            data: {
              stockReservado: { decrement: det.cantidad },
              stockVendido: { increment: det.cantidad },
            },
          });
        }
        if (principal.reserva) {
          await tx.reserva.update({
            where: { id: principal.reserva.id },
            data: { estado: EstadoReserva.CONFIRMADA_PAGO },
          });
        }
      }

      // 6. Anular orden secundaria y cancelar su reserva
      if (secundario.reserva) {
        await tx.reserva.update({
          where: { id: secundario.reserva.id },
          data: { estado: EstadoReserva.CANCELADA },
        });
      }

      await tx.pedido.update({
        where: { id: secundario.id },
        data: {
          estado: EstadoPedido.CANCELADO,
          total: new Prisma.Decimal(0),
          pagado: new Prisma.Decimal(0),
          saldo: new Prisma.Decimal(0),
          notas: `Fusionada dentro de ${principal.codigoOrden}`,
        },
      });

      return tx.pedido.update({
        where: { id: principal.id },
        data: {
          total: new Prisma.Decimal(totalConsolidado.toFixed(2)),
          pagado: new Prisma.Decimal(pagadoConsolidado.toFixed(2)),
          saldo: new Prisma.Decimal(saldoConsolidado.toFixed(2)),
          estado: estadoConsolidado,
        },
        include: {
          cliente: true,
          detalles: {
            include: { varianteProducto: { include: { producto: true } } },
          },
          reserva: true,
          pagos: true,
        },
      });
    });
  }
}