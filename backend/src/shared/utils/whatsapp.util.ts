export interface ItemResumenWa {
  codigoCorto: string;
  nombre: string;
  talla: string;
  color: string;
  cantidad: number;
  subtotal: number;
}

export interface DatosMensajeLiquidacion {
  nombreComercial: string;
  codigoOrden: string;
  clienteNombre: string;
  telefonoWa: string | null;
  items: ItemResumenWa[];
  total: number;
  pagado: number;
  saldo: number;
  telefonoYape: string | null;
  titularYape: string | null;
  expiraAt?: Date | null;
}

const EMOJI = {
  bolsa: '\u{1F6CD}\u{FE0F}',
  recibo: '\u{1F9FE}',
  celular: '\u{1F4F2}',
  reloj: '\u{23F3}',
  check: '\u{2705}',
  dinero: '\u{1F4B0}',
  billete: '\u{1F4B5}',
  rojo: '\u{1F534}',
  camion: '\u{1F69A}',
};

export function formatearTelefonoPeru(telefono: string | null | undefined): string | null {
  if (!telefono) return null;
  const soloDigitos = telefono.replace(/\D/g, '');
  if (soloDigitos.length === 9 && soloDigitos.startsWith('9')) {
    return `51${soloDigitos}`;
  }
  if (soloDigitos.length === 11 && soloDigitos.startsWith('519')) {
    return soloDigitos;
  }
  return soloDigitos.length >= 9 ? soloDigitos : null;
}

export function generarTextoLiquidacion(datos: DatosMensajeLiquidacion): string {
  const lineasItems = datos.items
    .map(
      (item) =>
        `• [${item.codigoCorto}] ${item.nombre} (${item.talla}/${item.color}) x${item.cantidad} = S/ ${item.subtotal.toFixed(2)}`
    )
    .join('\n');

  const bloqueYape = datos.telefonoYape
    ? `\n${EMOJI.celular} *Datos de pago Yape / Plin:*\nNúmero: *${datos.telefonoYape}*${
        datos.titularYape ? `\nTitular: ${datos.titularYape}` : ''
      }`
    : '';

  const bloqueExpiracion =
    datos.saldo > 0 && datos.expiraAt
      ? `\n${EMOJI.reloj} *Reserva válida hasta:* ${datos.expiraAt.toLocaleTimeString('es-PE', {
          hour: '2-digit',
          minute: '2-digit',
        })}`
      : '';

  const estadoTexto =
    datos.saldo <= 0
      ? `${EMOJI.check} *¡Pedido PAGADO al 100%!*`
      : `${EMOJI.dinero} *Total:* S/ ${datos.total.toFixed(2)}\n${EMOJI.billete} *Adelanto:* S/ ${datos.pagado.toFixed(2)}\n${EMOJI.rojo} *Saldo pendiente:* S/ ${datos.saldo.toFixed(2)}`;

  return [
    `¡Hola *${datos.clienteNombre}*! Gracias por comprar en *${datos.nombreComercial}* ${EMOJI.bolsa}`,
    ``,
    `${EMOJI.recibo} *Resumen de tu Orden ${datos.codigoOrden}:*`,
    lineasItems,
    ``,
    estadoTexto,
    bloqueExpiracion,
    bloqueYape,
    ``,
    datos.saldo > 0
      ? `Envíanos tu constancia por aquí y tus datos de envío (Nombre completo, DNI, Celular y Agencia Shalom/Olva o Dirección) para programar tu despacho ${EMOJI.camion}.`
      : `Por favor confírmanos tus datos de envío (Nombre completo, DNI, Celular y Agencia Shalom/Olva o Dirección) para despachar tu pedido ${EMOJI.camion}.`,
  ]
    .filter((linea, index, arr) => !(linea === '' && arr[index - 1] === ''))
    .join('\n');
}

export function generarUrlWhatsapp(telefonoWa: string | null | undefined, mensaje: string): string | null {
  const telefonoFormateado = formatearTelefonoPeru(telefonoWa);
  if (!telefonoFormateado) return null;
  return `https://api.whatsapp.com/send?phone=${telefonoFormateado}&text=${encodeURIComponent(mensaje)}`;
}