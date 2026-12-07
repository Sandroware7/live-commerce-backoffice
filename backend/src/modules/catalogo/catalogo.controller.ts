import { Request, Response, NextFunction } from 'express';
import { CatalogoService } from './catalogo.service';
import {
  CrearProductoInput,
  ActualizarProductoInput,
  AgregarVarianteInput,
} from './catalogo.schema';

const catalogoService = new CatalogoService();

export class CatalogoController {
  async listar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const soloActivos = req.query.activos === 'true';
      const busqueda = typeof req.query.q === 'string' ? req.query.q : undefined;
      const productos = await catalogoService.listarProductos(
        req.user!.negocioId,
        soloActivos,
        busqueda
      );
      res.status(200).json({ ok: true, data: productos });
    } catch (error) {
      next(error);
    }
  }

  async crear(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = req.body as CrearProductoInput;
      const producto = await catalogoService.crearProducto(req.user!.negocioId, data);
      res.status(201).json({
        ok: true,
        mensaje: `Producto [${producto.codigoCorto}] creado correctamente.`,
        data: producto,
      });
    } catch (error) {
      next(error);
    }
  }

  async actualizar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const data = req.body as ActualizarProductoInput;
      const producto = await catalogoService.actualizarProducto(req.user!.negocioId, id, data);
      res.status(200).json({
        ok: true,
        mensaje: 'Producto actualizado.',
        data: producto,
      });
    } catch (error) {
      next(error);
    }
  }

  async eliminar(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params;
      const resultado = await catalogoService.eliminarProducto(req.user!.negocioId, id);
      res.status(200).json({
        ok: true,
        mensaje: resultado.mensaje,
        data: resultado,
      });
    } catch (error) {
      next(error);
    }
  }

  async agregarVariante(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { productoId } = req.params;
      const data = req.body as AgregarVarianteInput;
      const variante = await catalogoService.agregarVariante(
        req.user!.negocioId,
        productoId,
        data
      );
      res.status(201).json({
        ok: true,
        mensaje: 'Variante agregada al producto.',
        data: variante,
      });
    } catch (error) {
      next(error);
    }
  }

  async ajustarStock(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { varianteId } = req.params;
      const { delta } = req.body as { delta: number };
      const variante = await catalogoService.ajustarStockDisponible(
        req.user!.negocioId,
        varianteId,
        delta
      );
      res.status(200).json({
        ok: true,
        mensaje: 'Stock actualizado.',
        data: variante,
      });
    } catch (error) {
      next(error);
    }
  }
}