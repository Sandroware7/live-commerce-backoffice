import {
  EstadoDespacho,
  EstadoPedido,
  EstadoReserva,
  Prisma,
} from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import {
  generarTextoLiquidacion,
  generarUrlWhatsapp,
} from '../../shared/utils/whatsapp.util';
import { RegistrarPagoInput } from './pagos.schema';

export class PagosService {
  async registrarPago(negocioId: string, pedidoId: string, data: RegistrarPagoInput) {
    return prisma.$transaction(async (tx) => {
      const pedido = await tx.pedido.findFirst({
        where: { id: pedidoId, negocioId },
        include: {
          cliente: true,
          detalles: true,
          reserva: true,
          despacho: true,
        },
      });

      if (!pedido) {
        throw new AppError('Pedido no encontrado.', 404);
      }

      if (
        pedido.estado === EstadoPedido.CANCELADO ||
        pedido.estado === EstadoPedido.VENCIDO
      ) {
        throw new AppError(
          `No puedes registrar pagos en una orden ${pedido.estado}.`,
          400
        );
      }

      const saldoActual = Number(pedido.saldo);
      if (saldoActual <= 0) {
        throw new AppError('Esta orden ya está pagada al 100%.', 400);
      }

      if (data.monto > saldoActual + 0.01) {
        throw new AppError(
          `El monto (S/ ${data.monto.toFixed(2)}) supera el saldo pendiente (S/ ${saldoActual.toFixed(2)}).`,
          400
        );
      }

      // Actualizar teléfono WhatsApp del cliente si se ingresó al cobrar
      if (data.telefonoWaCliente && !pedido.cliente.telefonoWa) {
        await tx.cliente.update({
          where: { id: pedido.clienteId },
          data: { telefonoWa: data.telefonoWaCliente },
        });
      }

      // 1. Registrar el pago
      await tx.pago.create({
        data: {
          pedidoId: pedido.id,
          tipo: data.tipo,
          metodo: data.metodo,
          monto: new Prisma.Decimal(data.monto.toFixed(2)),
          referencia: data.referencia || null,
        },
      });

      const eraPrimerPago = Number(pedido.pagado) === 0;
      const nuevoPagado = Number(pedido.pagado) + data.monto;
      const nuevoSaldo = Math.max(0, Number(pedido.total) - nuevoPagado);

      const nuevoEstado =
        nuevoSaldo <= 0.009 ? EstadoPedido.PAGADO : EstadoPedido.CON_ADELANTO;

      // 2. Si es el primer pago (adelanto o pago total), confirmar reserva y pasar stockReservado -> stockVendido (RN-04, RN-05)
      if (eraPrimerPago) {
        for (const det of pedido.detalles) {
          await tx.varianteProducto.update({
            where: { id: det.varianteProductoId },
            data: {
              stockReservado: { decrement: det.cantidad },
              stockVendido: { increment: det.cantidad },
            },
          });
        }

        if (pedido.reserva && pedido.reserva.estado === EstadoReserva.ACTIVA) {
          await tx.reserva.update({
            where: { id: pedido.reserva.id },
            data: { estado: EstadoReserva.CONFIRMADA_PAGO },
          });
        }
      }

      // 3. Crear o actualizar ficha de Despacho automáticamente
      if (!pedido.despacho) {
        await tx.despacho.create({
          data: {
            pedidoId: pedido.id,
            destinatario: pedido.cliente.nombreCompleto,
            telefono: data.telefonoWaCliente || pedido.cliente.telefonoWa || '',
            destinoDetalle: '',
            montoCobrar: new Prisma.Decimal(nuevoSaldo.toFixed(2)),
            estado: EstadoDespacho.PENDIENTE_DATOS,
          },
        });
      } else {
        await tx.despacho.update({
          where: { id: pedido.despacho.id },
          data: {
            montoCobrar: new Prisma.Decimal(nuevoSaldo.toFixed(2)),
          },
        });
      }

      return tx.pedido.update({
        where: { id: pedido.id },
        data: {
          pagado: new Prisma.Decimal(nuevoPagado.toFixed(2)),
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
          despacho: true,
        },
      });
    });
  }

  async obtenerLiquidacionWhatsapp(
    negocioId: string,
    pedidoId: string,
    telefonoOverride?: string
  ) {
    const pedido = await prisma.pedido.findFirst({
      where: { id: pedidoId, negocioId },
      include: {
        negocio: true,
        cliente: true,
        reserva: true,
        detalles: {
          include: {
            varianteProducto: {
              include: { producto: true },
            },
          },
        },
      },
    });

    if (!pedido) {
      throw new AppError('Pedido no encontrado.', 404);
    }

    const telefonoFinal = telefonoOverride || pedido.cliente.telefonoWa;

    const mensaje = generarTextoLiquidacion({
      nombreComercial: pedido.negocio.nombreComercial,
      codigoOrden: pedido.codigoOrden,
      clienteNombre: pedido.cliente.nombreCompleto || pedido.cliente.aliasLive || 'Cliente',
      telefonoWa: telefonoFinal,
      items: pedido.detalles.map((d) => ({
        codigoCorto: d.varianteProducto.producto.codigoCorto,
        nombre: d.varianteProducto.producto.nombre,
        talla: d.varianteProducto.talla,
        color: d.varianteProducto.color,
        cantidad: d.cantidad,
        subtotal: Number(d.subtotal),
      })),
      total: Number(pedido.total),
      pagado: Number(pedido.pagado),
      saldo: Number(pedido.saldo),
      telefonoYape: pedido.negocio.telefonoYape,
      titularYape: pedido.negocio.titularYape,
      expiraAt:
        pedido.reserva?.estado === 'ACTIVA' ? pedido.reserva.expiraAt : null,
    });

    const whatsappUrl = generarUrlWhatsapp(telefonoFinal, mensaje);

    return {
      codigoOrden: pedido.codigoOrden,
      telefonoWa: telefonoFinal,
      mensaje,
      whatsappUrl,
    };
  }
}