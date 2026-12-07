import { z } from 'zod';

export const capturarPedidoSchema = z.object({
  body: z.object({
    sesionLiveId: z.string().uuid('ID de sesión Live inválido'),
    varianteProductoId: z.string().uuid('ID de variante inválido'),
    cantidad: z.number().int().min(1, 'La cantidad mínima es 1').max(100),
    clienteId: z.string().uuid('ID de cliente inválido').optional(),
    aliasLive: z.string().trim().min(1).max(80).optional(),
    nombreCompleto: z.string().trim().min(2).max(120).optional(),
    telefonoWa: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El celular debe tener 9 dígitos y empezar con 9')
      .optional()
      .or(z.literal('')),
    notas: z.string().trim().max(300).optional(),
  }),
});

export const actualizarCantidadDetalleSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
    detalleId: z.string().uuid('ID de detalle inválido'),
  }),
  body: z.object({
    nuevaCantidad: z.number().int().min(0, 'La cantidad no puede ser negativa').max(100),
  }),
});

export const pedidoIdParamSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
  }),
});

export const fusionarPedidosSchema = z.object({
  body: z.object({
    pedidoPrincipalId: z.string().uuid('ID de orden principal inválido'),
    pedidoSecundarioId: z.string().uuid('ID de orden secundaria inválido'),
    telefonoWa: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El celular debe tener 9 dígitos y empezar con 9')
      .optional()
      .or(z.literal('')),
    nombreCompleto: z.string().trim().min(2).max(120).optional(),
  }),
});

export type CapturarPedidoInput = z.infer<typeof capturarPedidoSchema>['body'];
export type FusionarPedidosInput = z.infer<typeof fusionarPedidosSchema>['body'];