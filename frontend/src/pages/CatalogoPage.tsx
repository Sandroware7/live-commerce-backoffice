import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Minus,
  PackagePlus,
  Pencil,
  Trash2,
  ImagePlus,
  RotateCcw,
  X,
} from 'lucide-react';
import { catalogoService } from '../services/catalogo.service';
import { extraerMensajeError } from '../services/api.client';
import { Producto } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';

// Redimensiona y comprime la foto seleccionada a máx 600px JPEG para guardarla rápido y ligero
function comprimirImagenABase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_SIZE = 600;
        let width = img.width;
        let height = img.height;

        if (width > height && width > MAX_SIZE) {
          height = Math.round((height * MAX_SIZE) / width);
          width = MAX_SIZE;
        } else if (height > MAX_SIZE) {
          width = Math.round((width * MAX_SIZE) / height);
          height = MAX_SIZE;
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('No se pudo procesar la imagen.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Archivo de imagen inválido.'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Error leyendo el archivo.'));
    reader.readAsDataURL(file);
  });
}

export const CatalogoPage: React.FC = () => {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  // Modal nuevo producto
  const [modalProductoAbierto, setModalProductoAbierto] = useState(false);
  const [codigoCorto, setCodigoCorto] = useState('');
  const [nombre, setNombre] = useState('');
  const [precioBase, setPrecioBase] = useState('');
  const [imagenUrl, setImagenUrl] = useState<string | null>(null);
  const [tallaInicial, setTallaInicial] = useState('ÚNICA');
  const [colorInicial, setColorInicial] = useState('ESTÁNDAR');
  const [stockInicial, setStockInicial] = useState('10');
  const [guardando, setGuardando] = useState(false);

  // Modal editar producto
  const [productoEditando, setProductoEditando] = useState<Producto | null>(null);
  const [editCodigo, setEditCodigo] = useState('');
  const [editNombre, setEditNombre] = useState('');
  const [editPrecio, setEditPrecio] = useState('');
  const [editImagenUrl, setEditImagenUrl] = useState<string | null>(null);
  const [editActivo, setEditActivo] = useState(true);

  // Modal agregar variante
  const [productoParaVariante, setProductoParaVariante] = useState<Producto | null>(null);
  const [nuevaTalla, setNuevaTalla] = useState('');
  const [nuevoColor, setNuevoColor] = useState('');
  const [nuevoStock, setNuevoStock] = useState('5');

  const cargarProductos = async () => {
    try {
      const data = await catalogoService.listar(false, busqueda || undefined);
      setProductos(data);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, [busqueda]);

  const handleSeleccionarImagen = async (
    e: React.ChangeEvent<HTMLInputElement>,
    setter: (val: string | null) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const base64 = await comprimirImagenABase64(file);
      setter(base64);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleCrearProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      await catalogoService.crear({
        codigoCorto,
        nombre,
        precioBase: Number(precioBase),
        imagenUrl,
        variantes: [
          {
            talla: tallaInicial || 'ÚNICA',
            color: colorInicial || 'ESTÁNDAR',
            stockDisponible: Number(stockInicial) || 0,
          },
        ],
      });
      setModalProductoAbierto(false);
      setCodigoCorto('');
      setNombre('');
      setPrecioBase('');
      setImagenUrl(null);
      setTallaInicial('ÚNICA');
      setColorInicial('ESTÁNDAR');
      setStockInicial('10');
      setExito('Producto agregado al catálogo.');
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const abrirModalEditar = (prod: Producto) => {
    setProductoEditando(prod);
    setEditCodigo(prod.codigoCorto);
    setEditNombre(prod.nombre);
    setEditPrecio(String(Number(prod.precioBase)));
    setEditImagenUrl(prod.imagenUrl);
    setEditActivo(prod.activo);
  };

  const handleActualizarProducto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoEditando) return;
    setError(null);
    setGuardando(true);
    try {
      await catalogoService.actualizar(productoEditando.id, {
        codigoCorto: editCodigo,
        nombre: editNombre,
        precioBase: Number(editPrecio),
        imagenUrl: editImagenUrl,
        activo: editActivo,
      });
      setProductoEditando(null);
      setExito(`Producto [${editCodigo}] actualizado correctamente.`);
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminarProducto = async (prod: Producto) => {
    const confirmado = window.confirm(
      `¿Eliminar el producto [${prod.codigoCorto}] ${prod.nombre}? Si ya tuvo ventas se archivará para no alterar tus reportes.`
    );
    if (!confirmado) return;
    setError(null);
    try {
      const res = await catalogoService.eliminar(prod.id);
      setExito(res.mensaje);
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleReactivarProducto = async (prod: Producto) => {
    try {
      await catalogoService.actualizar(prod.id, { activo: true });
      setExito(`Producto [${prod.codigoCorto}] reactivado.`);
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleAgregarVariante = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!productoParaVariante) return;
    setGuardando(true);
    try {
      await catalogoService.agregarVariante(productoParaVariante.id, {
        talla: nuevaTalla || 'ÚNICA',
        color: nuevoColor || 'ESTÁNDAR',
        stockDisponible: Number(nuevoStock) || 0,
      });
      setProductoParaVariante(null);
      setNuevaTalla('');
      setNuevoColor('');
      setNuevoStock('5');
      setExito('Variante agregada.');
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const handleAjustarStock = async (varianteId: string, delta: number) => {
    try {
      await catalogoService.ajustarStock(varianteId, delta);
      await cargarProductos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Catálogo Rápido (Códigos Cortos)</h2>
          <p className="text-sm text-slate-500">
            Asigna códigos fáciles (A1, B2) y fotos para identificar tus prendas al instante
          </p>
        </div>
        <Button onClick={() => setModalProductoAbierto(true)}>
          <Plus className="w-4 h-4" />
          Nuevo Producto
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {exito && <Alert type="success" message={exito} onClose={() => setExito(null)} />}

      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          placeholder="Buscar por código corto (ej. A1) o nombre..."
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[44px]"
        />
      </div>

      {cargando ? (
        <Spinner texto="Cargando catálogo..." />
      ) : productos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <p className="text-slate-600 font-medium">No hay productos registrados todavía.</p>
          <p className="text-xs text-slate-400 mt-1">
            Crea tu primer producto con su código corto y foto para empezar.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {productos.map((prod) => (
            <div
              key={prod.id}
              className={`bg-white rounded-2xl border p-4 flex flex-col justify-between gap-4 transition-opacity ${
                prod.activo ? 'border-slate-200' : 'border-slate-200 opacity-65 bg-slate-50'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  {/* Foto + Código + Nombre */}
                  <div className="flex items-center gap-3">
                    {prod.imagenUrl ? (
                      <img
                        src={prod.imagenUrl}
                        alt={prod.nombre}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center font-mono font-extrabold text-base shrink-0">
                        {prod.codigoCorto}
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white font-mono font-bold text-xs">
                          {prod.codigoCorto}
                        </span>
                        {!prod.activo && <Badge color="gray">ARCHIVADO</Badge>}
                      </div>
                      <h3 className="font-bold text-slate-900 mt-1">{prod.nombre}</h3>
                      <p className="text-sm font-semibold text-emerald-700">
                        S/ {Number(prod.precioBase).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  {/* Botones de acción: Editar, Eliminar, + Variante */}
                  <div className="flex items-center gap-1">
                    {prod.activo ? (
                      <>
                        <button
                          type="button"
                          onClick={() => abrirModalEditar(prod)}
                          className="p-2 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg"
                          title="Editar producto o foto"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEliminarProducto(prod)}
                          className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Eliminar o archivar producto"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleReactivarProducto(prod)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1.5 rounded-lg"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reactivar
                      </button>
                    )}
                  </div>
                </div>

                {/* Variantes y Stock */}
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-500">
                      Variantes y stock:
                    </span>
                    {prod.activo && (
                      <button
                        type="button"
                        onClick={() => setProductoParaVariante(prod)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 px-2 py-1 rounded-lg"
                      >
                        <PackagePlus className="w-3.5 h-3.5" />
                        + Variante
                      </button>
                    )}
                  </div>

                  {prod.variantes.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between bg-slate-50 px-3 py-2 rounded-xl border border-slate-100 text-xs"
                    >
                      <div>
                        <span className="font-bold text-slate-800">
                          {v.talla} / {v.color}
                        </span>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge color={v.stockDisponible > 0 ? 'emerald' : 'rose'}>
                            Disp: {v.stockDisponible}
                          </Badge>
                          <Badge color="amber">Res: {v.stockReservado}</Badge>
                          <Badge color="blue">Vend: {v.stockVendido}</Badge>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAjustarStock(v.id, -1)}
                          disabled={v.stockDisponible <= 0}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 disabled:opacity-40"
                          title="Restar 1 disponible"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAjustarStock(v.id, 1)}
                          className="w-8 h-8 rounded-lg bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100"
                          title="Sumar 1 disponible"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear Producto con Foto */}
      <Modal
        open={modalProductoAbierto}
        onClose={() => setModalProductoAbierto(false)}
        title="Agregar Producto al Catálogo"
      >
        <form onSubmit={handleCrearProducto} className="space-y-4">
          {/* Selector de foto */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Foto del producto (Opcional)
            </label>
            <div className="flex items-center gap-3">
              {imagenUrl ? (
                <div className="relative">
                  <img
                    src={imagenUrl}
                    alt="Vista previa"
                    className="w-20 h-20 rounded-xl object-cover border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => setImagenUrl(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 w-full h-20 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-indigo-400 hover:bg-indigo-50/40 text-xs font-semibold text-slate-600">
                  <ImagePlus className="w-5 h-5 text-indigo-600" />
                  Subir foto o tomar captura
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleSeleccionarImagen(e, setImagenUrl)}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Código Corto *"
              placeholder="Ej. A1"
              maxLength={15}
              value={codigoCorto}
              onChange={(e) => setCodigoCorto(e.target.value.toUpperCase())}
              required
            />
            <div className="col-span-2">
              <Input
                label="Precio (S/) *"
                type="number"
                step="0.10"
                min="0.10"
                placeholder="45.00"
                value={precioBase}
                onChange={(e) => setPrecioBase(e.target.value)}
                required
              />
            </div>
          </div>

          <Input
            label="Nombre de la prenda o producto *"
            placeholder="Ej. Casaca Jean Oversize"
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            required
          />

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <Input
              label="Talla"
              placeholder="S, M, L, ÚNICA"
              value={tallaInicial}
              onChange={(e) => setTallaInicial(e.target.value)}
            />
            <Input
              label="Color"
              placeholder="Negro, Azul..."
              value={colorInicial}
              onChange={(e) => setColorInicial(e.target.value)}
            />
            <Input
              label="Stock Inicial"
              type="number"
              min="0"
              value={stockInicial}
              onChange={(e) => setStockInicial(e.target.value)}
              required
            />
          </div>

          <Button type="submit" fullWidth loading={guardando}>
            Guardar Producto
          </Button>
        </form>
      </Modal>

      {/* Modal Editar Producto */}
      <Modal
        open={Boolean(productoEditando)}
        onClose={() => setProductoEditando(null)}
        title={`Editar Producto [${productoEditando?.codigoCorto || ''}]`}
      >
        <form onSubmit={handleActualizarProducto} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Foto del producto
            </label>
            <div className="flex items-center gap-3">
              {editImagenUrl ? (
                <div className="relative">
                  <img
                    src={editImagenUrl}
                    alt="Vista previa"
                    className="w-20 h-20 rounded-xl object-cover border border-slate-300"
                  />
                  <button
                    type="button"
                    onClick={() => setEditImagenUrl(null)}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center justify-center gap-2 w-full h-20 border-2 border-dashed border-slate-300 rounded-xl cursor-pointer hover:border-indigo-400 text-xs font-semibold text-slate-600">
                  <ImagePlus className="w-5 h-5 text-indigo-600" />
                  Subir o cambiar foto
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleSeleccionarImagen(e, setEditImagenUrl)}
                  />
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Código Corto *"
              maxLength={15}
              value={editCodigo}
              onChange={(e) => setEditCodigo(e.target.value.toUpperCase())}
              required
            />
            <div className="col-span-2">
              <Input
                label="Precio (S/) *"
                type="number"
                step="0.10"
                min="0.10"
                value={editPrecio}
                onChange={(e) => setEditPrecio(e.target.value)}
                required
              />
            </div>
          </div>

          <Input
            label="Nombre del producto *"
            value={editNombre}
            onChange={(e) => setEditNombre(e.target.value)}
            required
          />

          <Button type="submit" fullWidth loading={guardando}>
            Guardar Cambios
          </Button>
        </form>
      </Modal>

      {/* Modal Agregar Variante */}
      <Modal
        open={Boolean(productoParaVariante)}
        onClose={() => setProductoParaVariante(null)}
        title={`Nueva Variante para [${productoParaVariante?.codigoCorto}] ${productoParaVariante?.nombre}`}
      >
        <form onSubmit={handleAgregarVariante} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Talla *"
              placeholder="Ej. M"
              value={nuevaTalla}
              onChange={(e) => setNuevaTalla(e.target.value)}
              required
            />
            <Input
              label="Color *"
              placeholder="Ej. Rojo"
              value={nuevoColor}
              onChange={(e) => setNuevoColor(e.target.value)}
              required
            />
          </div>
          <Input
            label="Stock Disponible *"
            type="number"
            min="0"
            value={nuevoStock}
            onChange={(e) => setNuevoStock(e.target.value)}
            required
          />
          <Button type="submit" fullWidth loading={guardando}>
            Agregar Variante
          </Button>
        </form>
      </Modal>
    </div>
  );
};