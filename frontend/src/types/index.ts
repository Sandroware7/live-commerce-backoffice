export type RolUsuario = 'ADMIN' | 'OPERADOR';
export type EstadoSesionLive = 'PROGRAMADA' | 'EN_VIVO' | 'CERRADA_VENTA' | 'FINALIZADA';
export type EstadoPedido =
  | 'RESERVADO'
  | 'CON_ADELANTO'
  | 'PAGADO'
  | 'LISTO_ENVIO'
  | 'DESPACHADO'
  | 'VENCIDO'
  | 'CANCELADO';
export type EstadoReserva = 'ACTIVA' | 'CONFIRMADA_PAGO' | 'EXPIRADA' | 'CANCELADA';
export type TipoPago = 'ADELANTO' | 'SALDO' | 'PAGO_TOTAL';
export type MetodoPago = 'YAPE' | 'PLIN' | 'TRANSFERENCIA' | 'EFECTIVO';
export type CourierDespacho = 'SHALOM' | 'OLVA' | 'MOTORIZADO_LIMA' | 'RECOJO_TIENDA';
export type EstadoDespacho = 'PENDIENTE_DATOS' | 'LISTO_ENVIO' | 'DESPACHADO';

export interface Usuario {
  id: string;
  nombre: string;
  email: string;
  rol: RolUsuario;
  activo?: boolean;
}

export interface Negocio {
  id: string;
  nombreComercial: string;
  telefonoYape: string | null;
  titularYape: string | null;
  ttlMinutosDefault: number;
}

export interface AuthResponseData {
  token: string;
  usuario: Usuario;
  negocio: Negocio;
}

export interface VarianteProducto {
  id: string;
  productoId: string;
  talla: string;
  color: string;
  stockDisponible: number;
  stockReservado: number;
  stockVendido: number;
}

export interface Producto {
  id: string;
  negocioId: string;
  codigoCorto: string;
  nombre: string;
  precioBase: string | number;
  imagenUrl: string | null;
  activo: boolean;
  variantes: VarianteProducto[];
}

export interface SesionLive {
  id: string;
  negocioId: string;
  titulo: string;
  plataforma: string;
  ttlMinutos: number;
  estado: EstadoSesionLive;
  iniciadaAt: string | null;
  cerradaAt: string | null;
  createdAt: string;
  negocio?: {
    nombreComercial: string;
    telefonoYape: string | null;
    titularYape: string | null;
  };
  _count?: {
    pedidos: number;
  };
}

export interface Cliente {
  id: string;
  negocioId: string;
  nombreCompleto: string;
  aliasLive: string | null;
  aliasSecundarios: string[];
  telefonoWa: string | null;
  dni: string | null;
  reputacionVencidos: number;
}

export interface DetallePedido {
  id: string;
  pedidoId: string;
  varianteProductoId: string;
  cantidad: number;
  precioUnitario: string | number;
  subtotal: string | number;
  varianteProducto: VarianteProducto & {
    producto: {
      id: string;
      codigoCorto: string;
      nombre: string;
      precioBase: string | number;
    };
  };
}

export interface Reserva {
  id: string;
  pedidoId: string;
  expiraAt: string;
  extensiones: number;
  estado: EstadoReserva;
}

export interface Pago {
  id: string;
  pedidoId: string;
  tipo: TipoPago;
  metodo: MetodoPago;
  monto: string | number;
  referencia: string | null;
  createdAt: string;
}

export interface Despacho {
  id: string;
  pedidoId: string;
  courier: CourierDespacho;
  destinatario: string;
  dni: string | null;
  telefono: string;
  destinoDetalle: string;
  montoCobrar: string | number;
  estado: EstadoDespacho;
  despachadoAt: string | null;
  pedido?: Pedido & {
    sesionLive?: { id: string; titulo: string };
  };
}

export interface Pedido {
  id: string;
  negocioId: string;
  sesionLiveId: string;
  clienteId: string;
  codigoOrden: string;
  estado: EstadoPedido;
  total: string | number;
  pagado: string | number;
  saldo: string | number;
  notas: string | null;
  createdAt: string;
  updatedAt: string;
  cliente: Cliente;
  detalles: DetallePedido[];
  reserva: Reserva | null;
  pagos: Pago[];
  despacho?: Despacho | null;
}

export interface LiquidacionWhatsapp {
  codigoOrden: string;
  telefonoWa: string | null;
  mensaje: string;
  whatsappUrl: string | null;
}

export interface DashboardResumen {
  sesionActiva: SesionLive | null;
  totalProductos: number;
  totalClientes: number;
  despachosPendientes: number;
  resumenSesiones: Array<{
    id: string;
    titulo: string;
    plataforma: string;
    estado: EstadoSesionLive;
    createdAt: string;
    ordenesValidas: number;
    recaudado: number;
    porCobrar: number;
  }>;
}

export interface ReporteSesion {
  sesion: {
    id: string;
    titulo: string;
    plataforma: string;
    estado: EstadoSesionLive;
    iniciadaAt: string | null;
    cerradaAt: string | null;
  };
  kpis: {
    totalCapturado: number;
    totalRecaudado: number;
    saldoPendiente: number;
    tasaConversionPago: number;
    ordenesPagadas: number;
    ordenesConAdelanto: number;
    ordenesReservadasSinPago: number;
    ordenesVencidas: number;
    ordenesCanceladas: number;
  };
  desgloseMetodosPago: Record<string, number>;
  topProductos: Array<{
    codigoCorto: string;
    nombre: string;
    unidadesVendidas: number;
    montoGenerado: number;
  }>;
}