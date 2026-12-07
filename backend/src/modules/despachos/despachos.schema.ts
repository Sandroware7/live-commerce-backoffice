import { z } from 'zod';
import { CourierDespacho } from '@prisma/client';

export const guardarDespachoSchema = z.object({
  params: z.object({
    pedidoId: z.string().uuid('ID de pedido inválido'),
  }),
  body: z.object({
    courier: z.nativeEnum(CourierDespacho),
    destinatario: z.string().trim().min(3, 'Ingresa el nombre completo del destinatario'),
    dni: z
      .string()
      .trim()
      .regex(/^\d{8}$/, 'El DNI debe tener 8 dígitos')
      .optional()
      .or(z.literal('')),
    telefono: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El teléfono debe tener 9 dígitos y empezar con 9'),
    destinoDetalle: z
      .string()
      .trim()
      .min(3, 'Indica la agencia Shalom/Olva, distrito o dirección exacta'),
    marcarListo: z.boolean().default(true),
  }),
});

export const despachoIdParamSchema = z.object({
  params: z.object({
    despachoId: z.string().uuid('ID de despacho inválido'),
  }),
});

export type GuardarDespachoInput = z.infer<typeof guardarDespachoSchema>['body'];