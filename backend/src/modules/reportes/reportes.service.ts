import { EstadoPedido } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';

export class ReportesService {
  async obtenerResumenGeneral(negocioId: string) {
    const [sesionActiva, totalProductos, totalClientes, despachosPendientes, ultimasSesiones] =
      await Promise.all([
        prisma.sesionLive.findFirst({
          where: { negocioId, estado: 'EN_VIVO' },
          include: { _count: { select: { pedidos: true } } },
        }),
        prisma.producto.count({ where: { negocioId, activo: true } }),
        prisma.cliente.count({ where: { negocioId } }),
        prisma.despacho.count({
          where: {
            pedido: { negocioId },
            estado: { in: ['PENDIENTE_DATOS', 'LISTO_ENVIO'] },
          },
        }),
        prisma.sesionLive.findMany({
          where: { negocioId },
          include: {
            pedidos: {
              select: { estado: true, total: true, pagado: true, saldo: true },
            },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
        }),
      ]);

    const resumenSesiones = ultimasSesiones.map((s) => {
      const validos = s.pedidos.filter(
        (p) => p.estado !== EstadoPedido.CANCELADO && p.estado !== EstadoPedido.VENCIDO
      );
      const recaudado = validos.reduce((acc, p) => acc + Number(p.pagado), 0);
      const porCobrar = validos.reduce((acc, p) => acc + Number(p.saldo), 0);
      return {
        id: s.id,
        titulo: s.titulo,
        plataforma: s.plataforma,
        estado: s.estado,
        createdAt: s.createdAt,
        ordenesValidas: validos.length,
        recaudado,
        porCobrar,
      };
    });

    return {
      sesionActiva,
      totalProductos,
      totalClientes,
      despachosPendientes,
      resumenSesiones,
    };
  }

  async obtenerReporteSesion(negocioId: string, sesionLiveId: string) {
    const sesion = await prisma.sesionLive.findFirst({
      where: { id: sesionLiveId, negocioId },
      include: {
        pedidos: {
          include: {
            cliente: true,
            detalles: {
              include: {
                varianteProducto: {
                  include: { producto: true },
                },
              },
            },
            pagos: true,
          },
        },
      },
    });

    if (!sesion) {
      throw new AppError('Sesión Live no encontrada.', 404);
    }

    let totalCapturado = 0;
    let totalRecaudado = 0;
    let saldoPendiente = 0;
    let ordenesPagadas = 0;
    let ordenesConAdelanto = 0;
    let ordenesReservadasSinPago = 0;
    let ordenesVencidas = 0;
    let ordenesCanceladas = 0;

    const metodosPagoMap: Record<string, number> = {
      YAPE: 0,
      PLIN: 0,
      TRANSFERENCIA: 0,
      EFECTIVO: 0,
    };

    const rankingProductosMap = new Map<
      string,
      { codigoCorto: string; nombre: string; unidadesVendidas: number; montoGenerado: number }
    >();

    for (const pedido of sesion.pedidos) {
      if (pedido.estado === EstadoPedido.VENCIDO) {
        ordenesVencidas++;
        continue;
      }
      if (pedido.estado === EstadoPedido.CANCELADO) {
        ordenesCanceladas++;
        continue;
      }

      totalCapturado += Number(pedido.total);
      totalRecaudado += Number(pedido.pagado);
      saldoPendiente += Number(pedido.saldo);

      if (
        pedido.estado === EstadoPedido.PAGADO ||
        pedido.estado === EstadoPedido.LISTO_ENVIO ||
        pedido.estado === EstadoPedido.DESPACHADO
      ) {
        ordenesPagadas++;
      } else if (pedido.estado === EstadoPedido.CON_ADELANTO) {
        ordenesConAdelanto++;
      } else if (pedido.estado === EstadoPedido.RESERVADO) {
        ordenesReservadasSinPago++;
      }

      for (const pago of pedido.pagos) {
        metodosPagoMap[pago.metodo] = (metodosPagoMap[pago.metodo] || 0) + Number(pago.monto);
      }

      for (const det of pedido.detalles) {
        const prod = det.varianteProducto.producto;
        const actual = rankingProductosMap.get(prod.id) ?? {
          codigoCorto: prod.codigoCorto,
          nombre: prod.nombre,
          unidadesVendidas: 0,
          montoGenerado: 0,
        };
        actual.unidadesVendidas += det.cantidad;
        actual.montoGenerado += Number(det.subtotal);
        rankingProductosMap.set(prod.id, actual);
      }
    }

    const totalOrdenesIntentadas = sesion.pedidos.length - ordenesCanceladas;
    const tasaConversionPago =
      totalOrdenesIntentadas > 0
        ? Math.round(((ordenesPagadas + ordenesConAdelanto) / totalOrdenesIntentadas) * 100)
        : 0;

    const topProductos = Array.from(rankingProductosMap.values()).sort(
      (a, b) => b.unidadesVendidas - a.unidadesVendidas
    );

    return {
      sesion: {
        id: sesion.id,
        titulo: sesion.titulo,
        plataforma: sesion.plataforma,
        estado: sesion.estado,
        iniciadaAt: sesion.iniciadaAt,
        cerradaAt: sesion.cerradaAt,
      },
      kpis: {
        totalCapturado,
        totalRecaudado,
        saldoPendiente,
        tasaConversionPago,
        ordenesPagadas,
        ordenesConAdelanto,
        ordenesReservadasSinPago,
        ordenesVencidas,
        ordenesCanceladas,
      },
      desgloseMetodosPago: metodosPagoMap,
      topProductos,
    };
  }
}