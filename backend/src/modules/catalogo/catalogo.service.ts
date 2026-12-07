import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import {
  CrearProductoInput,
  ActualizarProductoInput,
  AgregarVarianteInput,
} from './catalogo.schema';

export class CatalogoService {
  async listarProductos(negocioId: string, soloActivos = false, busqueda?: string) {
    return prisma.producto.findMany({
      where: {
        negocioId,
        ...(soloActivos ? { activo: true } : {}),
        ...(busqueda
          ? {
              OR: [
                { codigoCorto: { contains: busqueda.toUpperCase(), mode: 'insensitive' } },
                { nombre: { contains: busqueda, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        variantes: {
          orderBy: [{ talla: 'asc' }, { color: 'asc' }],
        },
      },
      orderBy: [{ activo: 'desc' }, { codigoCorto: 'asc' }],
    });
  }

  async crearProducto(negocioId: string, data: CrearProductoInput) {
    const codigoExiste = await prisma.producto.findUnique({
      where: {
        negocioId_codigoCorto: {
          negocioId,
          codigoCorto: data.codigoCorto,
        },
      },
    });

    if (codigoExiste) {
      throw new AppError(
        `Ya tienes un producto con el código "${data.codigoCorto}". Usa otro código corto.`,
        409
      );
    }

    return prisma.producto.create({
      data: {
        negocioId,
        codigoCorto: data.codigoCorto,
        nombre: data.nombre,
        precioBase: data.precioBase,
        imagenUrl: data.imagenUrl || null,
        variantes: {
          create: data.variantes.map((v) => ({
            talla: v.talla.toUpperCase(),
            color: v.color.toUpperCase(),
            stockDisponible: v.stockDisponible,
          })),
        },
      },
      include: {
        variantes: true,
      },
    });
  }

  async actualizarProducto(negocioId: string, productoId: string, data: ActualizarProductoInput) {
    const producto = await prisma.producto.findFirst({
      where: { id: productoId, negocioId },
    });

    if (!producto) {
      throw new AppError('Producto no encontrado en tu catálogo.', 404);
    }

    if (data.codigoCorto && data.codigoCorto !== producto.codigoCorto) {
      const duplicado = await prisma.producto.findUnique({
        where: {
          negocioId_codigoCorto: {
            negocioId,
            codigoCorto: data.codigoCorto,
          },
        },
      });
      if (duplicado) {
        throw new AppError(`El código "${data.codigoCorto}" ya pertenece a otro producto.`, 409);
      }
    }

    return prisma.producto.update({
      where: { id: productoId },
      data: {
        ...(data.codigoCorto !== undefined && { codigoCorto: data.codigoCorto }),
        ...(data.nombre !== undefined && { nombre: data.nombre }),
        ...(data.precioBase !== undefined && { precioBase: data.precioBase }),
        ...(data.imagenUrl !== undefined && { imagenUrl: data.imagenUrl }),
        ...(data.activo !== undefined && { activo: data.activo }),
      },
      include: { variantes: true },
    });
  }

  async eliminarProducto(negocioId: string, productoId: string) {
    const producto = await prisma.producto.findFirst({
      where: { id: productoId, negocioId },
      include: {
        variantes: {
          include: {
            _count: { select: { detallesPedido: true } },
          },
        },
      },
    });

    if (!producto) {
      throw new AppError('Producto no encontrado en tu catálogo.', 404);
    }

    const tieneReservasActivas = producto.variantes.some((v) => v.stockReservado > 0);
    if (tieneReservasActivas) {
      throw new AppError(
        'No puedes eliminar este producto porque tiene unidades reservadas en una transmisión.',
        400
      );
    }

    const tieneHistorialVentas = producto.variantes.some(
      (v) => v._count.detallesPedido > 0 || v.stockVendido > 0
    );

    if (tieneHistorialVentas) {
      await prisma.producto.update({
        where: { id: productoId },
        data: { activo: false },
      });
      return {
        eliminadoFisico: false,
        mensaje:
          'El producto ya tiene historial de ventas, por lo que fue archivado (ocultado de los Lives) para proteger tus reportes.',
      };
    }

    await prisma.producto.delete({
      where: { id: productoId },
    });

    return {
      eliminadoFisico: true,
      mensaje: 'Producto eliminado permanentemente del catálogo.',
    };
  }

  async agregarVariante(negocioId: string, productoId: string, data: AgregarVarianteInput) {
    const producto = await prisma.producto.findFirst({
      where: { id: productoId, negocioId },
    });

    if (!producto) {
      throw new AppError('Producto no encontrado.', 404);
    }

    const tallaNorm = data.talla.toUpperCase();
    const colorNorm = data.color.toUpperCase();

    const existeVariante = await prisma.varianteProducto.findUnique({
      where: {
        productoId_talla_color: {
          productoId,
          talla: tallaNorm,
          color: colorNorm,
        },
      },
    });

    if (existeVariante) {
      throw new AppError(
        `La variante Talla ${tallaNorm} / Color ${colorNorm} ya existe en este producto.`,
        409
      );
    }

    return prisma.varianteProducto.create({
      data: {
        productoId,
        talla: tallaNorm,
        color: colorNorm,
        stockDisponible: data.stockDisponible,
      },
    });
  }

  async ajustarStockDisponible(negocioId: string, varianteId: string, delta: number) {
    const variante = await prisma.varianteProducto.findFirst({
      where: {
        id: varianteId,
        producto: { negocioId },
      },
    });

    if (!variante) {
      throw new AppError('Variante de producto no encontrada.', 404);
    }

    const nuevoStock = variante.stockDisponible + delta;
    if (nuevoStock < 0) {
      throw new AppError(
        `No puedes restar ${Math.abs(delta)} unidades porque solo hay ${variante.stockDisponible} disponibles.`,
        400
      );
    }

    return prisma.varianteProducto.update({
      where: { id: varianteId },
      data: {
        stockDisponible: nuevoStock,
      },
    });
  }
}