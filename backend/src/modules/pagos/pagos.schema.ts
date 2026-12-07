import { z } from 'zod';
import { MetodoPago, TipoPago } from '@prisma/client';

export const registrarPagoSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
  }),
  body: z.object({
    tipo: z.nativeEnum(TipoPago),
    metodo: z.nativeEnum(MetodoPago),
    monto: z.number().positive('El monto del pago debe ser mayor a S/ 0.00'),
    referencia: z.string().trim().max(80).optional(),
    telefonoWaCliente: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El celular del cliente debe tener 9 dígitos y empezar con 9')
      .optional()
      .or(z.literal('')),
  }),
});

export const liquidacionWhatsappSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
  }),
  query: z.object({
    telefonoWa: z
      .string()
      .trim()
      .regex(/^9\d{8}$/)
      .optional(),
  }),
});

export type RegistrarPagoInput = z.infer<typeof registrarPagoSchema>['body'];