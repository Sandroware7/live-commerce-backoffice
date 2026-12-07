import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Clock,
  DollarSign,
  GitMerge,
  MessageCircle,
  Minus,
  Plus,
  Search,
  StopCircle,
  Trash2,
  UserPlus,
  BarChart3,
  Copy,
} from 'lucide-react';
import { livesService } from '../services/lives.service';
import { catalogoService } from '../services/catalogo.service';
import { operacionesService } from '../services/operaciones.service';
import { extraerMensajeError } from '../services/api.client';
import {
  Cliente,
  MetodoPago,
  Pedido,
  Producto,
  SesionLive,
  TipoPago,
  VarianteProducto,
} from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';

// Subcomponente de cuenta regresiva en vivo cada segundo
const CountdownReserva: React.FC<{ expiraAt: string }> = ({ expiraAt }) => {
  const [segundosRestantes, setSegundosRestantes] = useState<number>(() =>
    Math.max(0, Math.floor((new Date(expiraAt).getTime() - Date.now()) / 1000))
  );

  useEffect(() => {
    const calcular = () => {
      const diff = Math.max(0, Math.floor((new Date(expiraAt).getTime() - Date.now()) / 1000));
      setSegundosRestantes(diff);
    };
    calcular();
    const interval = setInterval(calcular, 1000);
    return () => clearInterval(interval);
  }, [expiraAt]);

  const minutos = Math.floor(segundosRestantes / 60);
  const segundos = segundosRestantes % 60;
  const esCritico = segundosRestantes <= 600; // menos de 10 min

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
        segundosRestantes === 0
          ? 'bg-rose-100 text-rose-800'
          : esCritico
          ? 'bg-amber-100 text-amber-800 animate-pulse'
          : 'bg-slate-100 text-slate-700'
      }`}
    >
      <Clock className="w-3.5 h-3.5" />
      {segundosRestantes === 0
        ? 'Expirando...'
        : `${String(minutos).padStart(2, '0')}:${String(segundos).padStart(2, '0')}`}
    </span>
  );
};

export const LiveConsolePage: React.FC = () => {
  const { id: sesionId } = useParams<{ id: string }>();

  const [sesion, setSesion] = useState<SesionLive | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [clientesSugeridos, setClientesSugeridos] = useState<Cliente[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Estado Captura en 3 Toques
  const [filtroCodigo, setFiltroCodigo] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] = useState<Producto | null>(null);
  const [varianteSeleccionada, setVarianteSeleccionada] = useState<VarianteProducto | null>(null);
  const [cantidad, setCantidad] = useState(1);

  const [busquedaCliente, setBusquedaCliente] = useState('');
  const [clienteSeleccionado, setClienteSeleccionado] = useState<Cliente | null>(null);
  const [aliasNuevo, setAliasNuevo] = useState('');
  const [telefonoNuevo, setTelefonoNuevo] = useState('');
  const [capturando, setCapturando] = useState(false);

  // Filtros de órdenes
  const [tabOrdenes, setTabOrdenes] = useState<'ACTIVAS' | 'PAGADAS' | 'TODAS'>('ACTIVAS');

  // Modal Cobro (Adelanto / Saldo / Pago Total)
  const [pedidoCobrar, setPedidoCobrar] = useState<Pedido | null>(null);
  const [tipoPago, setTipoPago] = useState<TipoPago>('ADELANTO');
  const [metodoPago, setMetodoPago] = useState<MetodoPago>('YAPE');
  const [montoPago, setMontoPago] = useState('');
  const [referenciaPago, setReferenciaPago] = useState('');
  const [telefonoClienteCobro, setTelefonoClienteCobro] = useState('');
  const [procesandoPago, setProcesandoPago] = useState(false);

  // Modal WhatsApp Liquidación
  const [modalWaAbierto, setModalWaAbierto] = useState(false);
  const [textoWa, setTextoWa] = useState('');
  const [urlWa, setUrlWa] = useState<string | null>(null);
  const [telefonoWaManual, setTelefonoWaManual] = useState('');
  const [pedidoWaActual, setPedidoWaActual] = useState<Pedido | null>(null);

  // Modal Fusión de Identidades (RN-06)
  const [modalFusionAbierto, setModalFusionAbierto] = useState(false);
  const [pedidoPrincipalId, setPedidoPrincipalId] = useState('');
  const [pedidoSecundarioId, setPedidoSecundarioId] = useState('');
  const [telefonoFusion, setTelefonoFusion] = useState('');
  const [fusionando, setFusionando] = useState(false);

  const cargarTodo = useCallback(async () => {
    if (!sesionId) return;
    try {
      const [sesionData, catalogoData, pedidosData, clientesData] = await Promise.all([
        livesService.obtenerDetalle(sesionId),
        catalogoService.listar(true),
        operacionesService.listarPedidosSesion(sesionId),
        operacionesService.buscarClientes(''),
      ]);
      setSesion(sesionData);
      setProductos(catalogoData);
      setPedidos(pedidosData);
      setClientesSugeridos(clientesData);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  }, [sesionId]);

  useEffect(() => {
    cargarTodo();
    // Refresco automático cada 20s para reflejar expiraciones del cron job
    const timer = setInterval(cargarTodo, 20000);
    return () => clearInterval(timer);
  }, [cargarTodo]);

  // Buscar clientes al escribir
  useEffect(() => {
    const timeout = setTimeout(async () => {
      try {
        const res = await operacionesService.buscarClientes(busquedaCliente);
        setClientesSugeridos(res);
      } catch {
        // Silencioso en búsqueda rápida
      }
    }, 200);
    return () => clearTimeout(timeout);
  }, [busquedaCliente]);

  const productosFiltrados = useMemo(() => {
    const q = filtroCodigo.trim().toLowerCase();
    if (!q) return productos;
    return productos.filter(
      (p) =>
        p.codigoCorto.toLowerCase().includes(q) || p.nombre.toLowerCase().includes(q)
    );
  }, [productos, filtroCodigo]);

  const ordenesAbiertas = useMemo(
    () =>
      pedidos.filter(
        (p) => p.estado === 'RESERVADO' || p.estado === 'CON_ADELANTO'
      ),
    [pedidos]
  );

  const ordenesFiltradas = useMemo(() => {
    if (tabOrdenes === 'ACTIVAS') return ordenesAbiertas;
    if (tabOrdenes === 'PAGADAS') {
      return pedidos.filter((p) =>
        ['PAGADO', 'LISTO_ENVIO', 'DESPACHADO'].includes(p.estado)
      );
    }
    return pedidos;
  }, [pedidos, ordenesAbiertas, tabOrdenes]);

  // TOQUE 1: Seleccionar producto y variante
  const handleSeleccionarProducto = (prod: Producto) => {
    setProductoSeleccionado(prod);
    setCantidad(1);
    const primeraConStock = prod.variantes.find((v) => v.stockDisponible > 0);
    setVarianteSeleccionada(primeraConStock ?? prod.variantes[0] ?? null);
  };

  // TOQUE 3: Confirmar captura rápida
  const handleConfirmarCaptura = async () => {
    if (!sesionId || !varianteSeleccionada) return;
    if (!clienteSeleccionado && !aliasNuevo.trim()) {
      setError('Selecciona un cliente o escribe su @alias de TikTok / nombre.');
      return;
    }

    setError(null);
    setCapturando(true);
    try {
      const pedidoActualizado = await operacionesService.capturarPedido({
        sesionLiveId: sesionId,
        varianteProductoId: varianteSeleccionada.id,
        cantidad,
        ...(clienteSeleccionado
          ? { clienteId: clienteSeleccionado.id }
          : {
              aliasLive: aliasNuevo.trim(),
              nombreCompleto: aliasNuevo.trim(),
              telefonoWa: telefonoNuevo.trim() || undefined,
            }),
      });

      setFeedback(
        `¡Listo! Agregado a orden ${pedidoActualizado.codigoOrden} (${pedidoActualizado.cliente.nombreCompleto})`
      );
      setTimeout(() => setFeedback(null), 3500);

      // Limpiar selección de cliente para el siguiente comentario en vivo
      setClienteSeleccionado(null);
      setAliasNuevo('');
      setTelefonoNuevo('');
      setCantidad(1);

      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCapturando(false);
    }
  };

  const handleModificarCantidad = async (
    pedidoId: string,
    detalleId: string,
    nuevaCantidad: number
  ) => {
    try {
      await operacionesService.actualizarCantidadDetalle(
        pedidoId,
        detalleId,
        nuevaCantidad
      );
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleExtenderReserva = async (pedidoId: string) => {
    try {
      await operacionesService.extenderReserva(pedidoId, 30);
      setFeedback('Reserva extendida +30 minutos.');
      setTimeout(() => setFeedback(null), 3000);
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleCancelarOrden = async (pedido: Pedido) => {
    const confirmado = window.confirm(
      `¿Anular orden ${pedido.codigoOrden} de ${pedido.cliente.nombreCompleto}? El stock reservado volverá a disponible.`
    );
    if (!confirmado) return;
    try {
      await operacionesService.cancelarPedido(pedido.id);
      setFeedback(`Orden ${pedido.codigoOrden} anulada y stock liberado.`);
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  // Abrir modal de cobro
  const abrirModalCobro = (pedido: Pedido) => {
    setPedidoCobrar(pedido);
    const saldo = Number(pedido.saldo);
    setMontoPago(saldo.toFixed(2));
    setTipoPago(Number(pedido.pagado) > 0 ? 'SALDO' : 'PAGO_TOTAL');
    setMetodoPago('YAPE');
    setReferenciaPago('');
    setTelefonoClienteCobro(pedido.cliente.telefonoWa || '');
  };

  const handleRegistrarPago = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pedidoCobrar) return;
    setProcesandoPago(true);
    setError(null);
    try {
      const montoNum = Number(montoPago);
      const saldoNum = Number(pedidoCobrar.saldo);
      const tipoCalculado: TipoPago =
        montoNum < saldoNum - 0.01
          ? 'ADELANTO'
          : Number(pedidoCobrar.pagado) > 0
          ? 'SALDO'
          : 'PAGO_TOTAL';

      await operacionesService.registrarPago(pedidoCobrar.id, {
        tipo: tipoCalculado,
        metodo: metodoPago,
        monto: montoNum,
        referencia: referenciaPago.trim() || undefined,
        telefonoWaCliente: telefonoClienteCobro.trim() || undefined,
      });

      setPedidoCobrar(null);
      setFeedback('¡Pago registrado y stock confirmado como vendido!');
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setProcesandoPago(false);
    }
  };

  // Abrir resumen WhatsApp
  const abrirLiquidacionWhatsapp = async (pedido: Pedido, telefonoCustom?: string) => {
    try {
      const data = await operacionesService.obtenerLiquidacionWhatsapp(
        pedido.id,
        telefonoCustom
      );
      setPedidoWaActual(pedido);
      setTextoWa(data.mensaje);
      setUrlWa(data.whatsappUrl);
      setTelefonoWaManual(data.telefonoWa || '');
      setModalWaAbierto(true);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleRecalcularLinkWa = async () => {
    if (!pedidoWaActual) return;
    await abrirLiquidacionWhatsapp(pedidoWaActual, telefonoWaManual || undefined);
  };

  const handleCopiarMensajeWa = () => {
    navigator.clipboard.writeText(textoWa);
    setFeedback('Mensaje copiado al portapapeles. Pégalo en WhatsApp.');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Fusión de órdenes (RN-06)
  const handleFusionar = async (e: React.FormEvent) => {
    e.preventDefault();
    setFusionando(true);
    setError(null);
    try {
      const res = await operacionesService.fusionarPedidos({
        pedidoPrincipalId,
        pedidoSecundarioId,
        telefonoWa: telefonoFusion.trim() || undefined,
      });
      setModalFusionAbierto(false);
      setPedidoPrincipalId('');
      setPedidoSecundarioId('');
      setTelefonoFusion('');
      setFeedback(`¡Órdenes fusionadas en ${res.codigoOrden}!`);
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setFusionando(false);
    }
  };

  const handleCerrarCaptura = async () => {
    if (!sesionId) return;
    if (
      !window.confirm(
        '¿Cerrar la captura de ventas en vivo? Podrás seguir cobrando y enviando liquidaciones por WhatsApp.'
      )
    ) {
      return;
    }
    try {
      await livesService.cerrarVenta(sesionId);
      await cargarTodo();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  if (cargando) return <Spinner texto="Abriendo consola en vivo..." />;
  if (!sesion) return <Alert type="error" message="Sesión Live no encontrada." />;

  const estaEnVivo = sesion.estado === 'EN_VIVO' || sesion.estado === 'CERRADA_VENTA';

  return (
    <div className="space-y-4">
      {/* Cabecera de la sesión */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            to="/lives"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                {sesion.titulo}
              </h2>
              <Badge color={estaEnVivo ? 'rose' : 'amber'}>{sesion.estado}</Badge>
            </div>
            <p className="text-xs text-slate-500">
              {sesion.plataforma} • TTL Reserva: {sesion.ttlMinutos} min •{' '}
              {ordenesAbiertas.length} órdenes abiertas
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {ordenesAbiertas.length >= 2 && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPedidoPrincipalId(ordenesAbiertas[0].id);
                setPedidoSecundarioId(ordenesAbiertas[1].id);
                setModalFusionAbierto(true);
              }}
            >
              <GitMerge className="w-4 h-4" />
              Fusionar Clientes
            </Button>
          )}

          {estaEnVivo && (
            <Button size="sm" variant="danger" onClick={handleCerrarCaptura}>
              <StopCircle className="w-4 h-4" />
              Cerrar Captura
            </Button>
          )}

          <Link to={`/lives/${sesion.id}/reporte`}>
            <Button size="sm" variant="secondary">
              <BarChart3 className="w-4 h-4" />
              KPIs
            </Button>
          </Link>
        </div>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {feedback && (
        <Alert type="success" message={feedback} onClose={() => setFeedback(null)} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* COLUMNA IZQUIERDA: CAPTURA TÁCTIL EN 3 TOQUES */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
              Captura Rápida (3 Toques)
            </h3>
            {!estaEnVivo && (
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-lg">
                Captura cerrada
              </span>
            )}
          </div>

          {/* TOQUE 1: Elegir Producto y Variante */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold text-indigo-600">
              1. Toca el código corto del producto:
            </p>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Filtrar código (A1, B2)..."
                value={filtroCodigo}
                onChange={(e) => setFiltroCodigo(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-xl min-h-[42px]"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-52 overflow-y-auto pr-1">
              {productosFiltrados.map((prod) => {
                const stockTotal = prod.variantes.reduce(
                  (acc, v) => acc + v.stockDisponible,
                  0
                );
                const seleccionado = productoSeleccionado?.id === prod.id;
                return (
                  <button
                    key={prod.id}
                    type="button"
                    disabled={!estaEnVivo || stockTotal <= 0}
                    onClick={() => handleSeleccionarProducto(prod)}
                    className={`p-2.5 rounded-xl border text-left transition-all min-h-[56px] flex flex-col justify-between ${
                      seleccionado
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : stockTotal <= 0
                        ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-60'
                        : 'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="font-mono font-extrabold text-sm">
                        {prod.codigoCorto}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-1.5 py-0.5 rounded ${
                          seleccionado
                            ? 'bg-white/20 text-white'
                            : stockTotal > 0
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        {stockTotal}u
                      </span>
                    </div>
                    <p
                      className={`text-xs truncate mt-1 ${
                        seleccionado ? 'text-indigo-100' : 'text-slate-600'
                      }`}
                    >
                      {prod.nombre} • S/{Number(prod.precioBase).toFixed(0)}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selector de Variante y Cantidad */}
            {productoSeleccionado && (
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 space-y-2.5">
                <p className="text-xs font-semibold text-slate-700">
                  Variante de <strong>[{productoSeleccionado.codigoCorto}]</strong>:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {productoSeleccionado.variantes.map((v) => {
                    const activa = varianteSeleccionada?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        disabled={v.stockDisponible <= 0}
                        onClick={() => {
                          setVarianteSeleccionada(v);
                          setCantidad(1);
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-bold border min-h-[40px] ${
                          activa
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : v.stockDisponible <= 0
                            ? 'bg-slate-100 text-slate-400 border-slate-200 line-through'
                            : 'bg-white text-slate-800 border-slate-300'
                        }`}
                      >
                        {v.talla} / {v.color} ({v.stockDisponible})
                      </button>
                    );
                  })}
                </div>

                {varianteSeleccionada && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-semibold text-slate-700">Cantidad:</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCantidad((c) => Math.max(1, c - 1))}
                        className="w-10 h-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center font-bold"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center font-extrabold text-base">
                        {cantidad}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCantidad((c) =>
                            Math.min(varianteSeleccionada.stockDisponible, c + 1)
                          )
                        }
                        className="w-10 h-10 rounded-xl bg-white border border-slate-300 flex items-center justify-center font-bold"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* TOQUE 2: Seleccionar o Crear Comprador */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <p className="text-xs font-bold text-indigo-600">
              2. Selecciona comprador o escribe @alias del Live:
            </p>

            {/* Chips de órdenes abiertas actuales para 1 toque */}
            {ordenesAbiertas.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {ordenesAbiertas.slice(0, 6).map((ord) => {
                  const esEste = clienteSeleccionado?.id === ord.clienteId;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setClienteSeleccionado(ord.cliente);
                        setAliasNuevo('');
                      }}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border min-h-[36px] ${
                        esEste
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {ord.codigoOrden} {ord.cliente.aliasLive || ord.cliente.nombreCompleto}
                    </button>
                  );
                })}
              </div>
            )}

            <input
              type="text"
              placeholder="Buscar cliente existente o escribir nuevo @usuario..."
              value={busquedaCliente}
              onChange={(e) => {
                setBusquedaCliente(e.target.value);
                setAliasNuevo(e.target.value);
                setClienteSeleccionado(null);
              }}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl min-h-[44px]"
            />

            {/* Resultados rápidos de clientes */}
            {busquedaCliente && clientesSugeridos.length > 0 && !clienteSeleccionado && (
              <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                {clientesSugeridos.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setClienteSeleccionado(c);
                      setBusquedaCliente(c.aliasLive || c.nombreCompleto);
                    }}
                    className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50 flex items-center justify-between"
                  >
                    <span className="font-bold text-slate-800">
                      {c.aliasLive ? `@${c.aliasLive} - ` : ''}
                      {c.nombreCompleto}
                    </span>
                    <span className="text-slate-500">{c.telefonoWa || 'Sin WA'}</span>
                  </button>
                ))}
              </div>
            )}

            {!clienteSeleccionado && aliasNuevo.trim().length > 0 && (
              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
                  Nuevo cliente: <strong>{aliasNuevo}</strong>
                </div>
                <input
                  type="text"
                  placeholder="Celular WhatsApp opcional (9 dígitos)"
                  maxLength={9}
                  value={telefonoNuevo}
                  onChange={(e) => setTelefonoNuevo(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg min-h-[38px]"
                />
              </div>
            )}
          </div>

          {/* TOQUE 3: Botón Confirmar */}
          <Button
            type="button"
            fullWidth
            size="lg"
            className="min-h-[52px] text-base"
            disabled={
              !estaEnVivo ||
              !varianteSeleccionada ||
              (!clienteSeleccionado && !aliasNuevo.trim())
            }
            loading={capturando}
            onClick={handleConfirmarCaptura}
          >
            <Check className="w-5 h-5" />
            {varianteSeleccionada && productoSeleccionado
              ? `Separar [${productoSeleccionado.codigoCorto}] x${cantidad} (S/ ${(
                  Number(productoSeleccionado.precioBase) * cantidad
                ).toFixed(2)})`
              : 'Confirmar Separación'}
          </Button>
        </div>

        {/* COLUMNA DERECHA: ÓRDENES CONSOLIDADAS EN VIVO */}
        <div className="lg:col-span-7 space-y-3">
          {/* Tabs de filtro */}
          <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200">
            <button
              type="button"
              onClick={() => setTabOrdenes('ACTIVAS')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors min-h-[40px] ${
                tabOrdenes === 'ACTIVAS'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Pendientes ({ordenesAbiertas.length})
            </button>
            <button
              type="button"
              onClick={() => setTabOrdenes('PAGADAS')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors min-h-[40px] ${
                tabOrdenes === 'PAGADAS'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Pagadas (
              {
                pedidos.filter((p) =>
                  ['PAGADO', 'LISTO_ENVIO', 'DESPACHADO'].includes(p.estado)
                ).length
              }
              )
            </button>
            <button
              type="button"
              onClick={() => setTabOrdenes('TODAS')}
              className={`flex-1 py-2 text-xs font-bold rounded-xl transition-colors min-h-[40px] ${
                tabOrdenes === 'TODAS'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Todas ({pedidos.length})
            </button>
          </div>

          {ordenesFiltradas.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              No hay órdenes en esta pestaña todavía.
            </div>
          ) : (
            <div className="space-y-3">
              {ordenesFiltradas.map((pedido) => {
                const esAbierta =
                  pedido.estado === 'RESERVADO' || pedido.estado === 'CON_ADELANTO';

                return (
                  <div
                    key={pedido.id}
                    className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm"
                  >
                    {/* Cabecera de orden */}
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-extrabold text-sm bg-slate-900 text-white px-2.5 py-0.5 rounded-lg">
                            {pedido.codigoOrden}
                          </span>
                          <span className="font-bold text-slate-900">
                            {pedido.cliente.nombreCompleto}
                          </span>
                          {pedido.cliente.aliasLive && (
                            <span className="text-xs text-indigo-600 font-semibold">
                              (@{pedido.cliente.aliasLive})
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          WhatsApp: {pedido.cliente.telefonoWa || 'Sin registrar'}
                          {pedido.cliente.reputacionVencidos > 0 && (
                            <span className="ml-2 text-rose-600 font-semibold">
                              • {pedido.cliente.reputacionVencidos} reserva(s) vencida(s) previas
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {pedido.reserva?.estado === 'ACTIVA' && (
                          <CountdownReserva expiraAt={pedido.reserva.expiraAt} />
                        )}
                        <Badge
                          color={
                            pedido.estado === 'PAGADO' ||
                            pedido.estado === 'LISTO_ENVIO' ||
                            pedido.estado === 'DESPACHADO'
                              ? 'emerald'
                              : pedido.estado === 'CON_ADELANTO'
                              ? 'blue'
                              : pedido.estado === 'RESERVADO'
                              ? 'amber'
                              : 'rose'
                          }
                        >
                          {pedido.estado}
                        </Badge>
                      </div>
                    </div>

                    {/* Lista de prendas consolidadas */}
                    <div className="bg-slate-50 rounded-xl p-2.5 divide-y divide-slate-200/70">
                      {pedido.detalles.map((det) => (
                        <div
                          key={det.id}
                          className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-bold text-slate-900">
                              [{det.varianteProducto.producto.codigoCorto}]{' '}
                              {det.varianteProducto.producto.nombre}
                            </span>
                            <span className="text-slate-500 ml-1.5">
                              ({det.varianteProducto.talla}/{det.varianteProducto.color})
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {esAbierta && (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleModificarCantidad(
                                      pedido.id,
                                      det.id,
                                      det.cantidad - 1
                                    )
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="font-bold px-1.5">x{det.cantidad}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleModificarCantidad(
                                      pedido.id,
                                      det.id,
                                      det.cantidad + 1
                                    )
                                  }
                                  className="w-7 h-7 rounded-lg bg-white border border-slate-300 flex items-center justify-center"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                            {!esAbierta && (
                              <span className="font-bold">x{det.cantidad}</span>
                            )}
                            <span className="font-bold text-slate-900 w-16 text-right">
                              S/ {Number(det.subtotal).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Totales y botones táctiles de acción */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <div className="text-xs space-x-3">
                        <span>
                          Total: <strong>S/ {Number(pedido.total).toFixed(2)}</strong>
                        </span>
                        <span className="text-emerald-700">
                          Pagado: <strong>S/ {Number(pedido.pagado).toFixed(2)}</strong>
                        </span>
                        <span className="text-rose-700">
                          Saldo: <strong>S/ {Number(pedido.saldo).toFixed(2)}</strong>
                        </span>
                      </div>

                      {pedido.estado !== 'CANCELADO' && pedido.estado !== 'VENCIDO' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => abrirLiquidacionWhatsapp(pedido)}
                          >
                            <MessageCircle className="w-4 h-4 text-emerald-600" />
                            WhatsApp
                          </Button>

                          {Number(pedido.saldo) > 0 && (
                            <Button
                              size="sm"
                              variant="success"
                              onClick={() => abrirModalCobro(pedido)}
                            >
                              <DollarSign className="w-4 h-4" />
                              Registrar Pago
                            </Button>
                          )}

                          {pedido.reserva?.estado === 'ACTIVA' && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleExtenderReserva(pedido.id)}
                            >
                              +30m
                            </Button>
                          )}

                          {esAbierta && (
                            <button
                              type="button"
                              onClick={() => handleCancelarOrden(pedido)}
                              className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50"
                              title="Anular orden"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Modal Registrar Pago / Adelanto */}
      <Modal
        open={Boolean(pedidoCobrar)}
        onClose={() => setPedidoCobrar(null)}
        title={`Registrar Pago - Orden ${pedidoCobrar?.codigoOrden}`}
      >
        {pedidoCobrar && (
          <form onSubmit={handleRegistrarPago} className="space-y-4">
            <div className="bg-slate-50 p-3 rounded-xl text-xs space-y-1">
              <p>
                Cliente: <strong>{pedidoCobrar.cliente.nombreCompleto}</strong>
              </p>
              <p>
                Saldo pendiente:{' '}
                <strong className="text-rose-600 text-sm">
                  S/ {Number(pedidoCobrar.saldo).toFixed(2)}
                </strong>
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Método de pago
                </label>
                <select
                  value={metodoPago}
                  onChange={(e) => setMetodoPago(e.target.value as MetodoPago)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm min-h-[44px]"
                >
                  <option value="YAPE">Yape</option>
                  <option value="PLIN">Plin</option>
                  <option value="TRANSFERENCIA">Transferencia</option>
                  <option value="EFECTIVO">Efectivo</option>
                </select>
              </div>

              <Input
                label="Monto recibido (S/) *"
                type="number"
                step="0.10"
                min="0.10"
                max={Number(pedidoCobrar.saldo)}
                value={montoPago}
                onChange={(e) => setMontoPago(e.target.value)}
                required
              />
            </div>

            <Input
              label="Celular WhatsApp del cliente (9 dígitos)"
              placeholder="987654321"
              maxLength={9}
              value={telefonoClienteCobro}
              onChange={(e) =>
                setTelefonoClienteCobro(e.target.value.replace(/\D/g, ''))
              }
            />

            <Input
              label="N° Operación / Nota (Opcional)"
              placeholder="Ej. Yape 14:25"
              value={referenciaPago}
              onChange={(e) => setReferenciaPago(e.target.value)}
            />

            <Button type="submit" fullWidth size="lg" variant="success" loading={procesandoPago}>
              Confirmar Pago
            </Button>
          </form>
        )}
      </Modal>

{/* Modal Resumen WhatsApp */}
      <Modal
        open={modalWaAbierto}
        onClose={() => setModalWaAbierto(false)}
        title={`Enviar Liquidación - ${pedidoWaActual?.codigoOrden || ''}`}
      >
        <div className="space-y-4">
          <div className="flex gap-2 items-end">
            <Input
              label="Celular WhatsApp (9 dígitos)"
              placeholder="987654321"
              maxLength={9}
              value={telefonoWaManual}
              onChange={(e) =>
                setTelefonoWaManual(e.target.value.replace(/\D/g, ''))
              }
            />
            <Button type="button" variant="secondary" onClick={handleRecalcularLinkWa}>
              Restaurar texto
            </Button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Mensaje (puedes editarlo antes de enviar):
            </label>
            <textarea
              rows={9}
              value={textoWa}
              onChange={(e) => setTextoWa(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white p-3 text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button type="button" variant="secondary" onClick={handleCopiarMensajeWa}>
              <Copy className="w-4 h-4" />
              Copiar Texto
            </Button>

            {telefonoWaManual.length === 9 && telefonoWaManual.startsWith('9') ? (
               <a
                href={`https://api.whatsapp.com/send?phone=51${telefonoWaManual}&text=${encodeURIComponent(textoWa)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 font-semibold rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 px-4 py-2.5 text-sm min-h-[44px]"
              >
                <MessageCircle className="w-4 h-4" />
                Abrir en WhatsApp
              </a>
            ) : (
              <Button type="button" disabled>
                Ingresa celular (9 dígitos)
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* Modal Fusión de Identidades (RN-06) */}
      <Modal
        open={modalFusionAbierto}
        onClose={() => setModalFusionAbierto(false)}
        title="Fusionar Dos Órdenes del Mismo Cliente"
      >
        <form onSubmit={handleFusionar} className="space-y-4">
          <p className="text-xs text-slate-600">
            Si un comprador pidió con su usuario de TikTok y luego escribió con otro nombre en
            WhatsApp, une ambas órdenes aquí sin perder stock.
          </p>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Orden Principal (la que se mantiene)
            </label>
            <select
              value={pedidoPrincipalId}
              onChange={(e) => setPedidoPrincipalId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm min-h-[44px]"
              required
            >
              {ordenesAbiertas.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigoOrden} - {o.cliente.nombreCompleto} (S/ {Number(o.total).toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Orden Secundaria (se anexará y anulará)
            </label>
            <select
              value={pedidoSecundarioId}
              onChange={(e) => setPedidoSecundarioId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm min-h-[44px]"
              required
            >
              {ordenesAbiertas.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigoOrden} - {o.cliente.nombreCompleto} (S/ {Number(o.total).toFixed(2)})
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Celular WhatsApp unificado (opcional)"
            placeholder="987654321"
            maxLength={9}
            value={telefonoFusion}
            onChange={(e) => setTelefonoFusion(e.target.value.replace(/\D/g, ''))}
          />

          <Button type="submit" fullWidth loading={fusionando}>
            <GitMerge className="w-4 h-4" />
            Unir Órdenes Ahora
          </Button>
        </form>
      </Modal>
    </div>
  );
};