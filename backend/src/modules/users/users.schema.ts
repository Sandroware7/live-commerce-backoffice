import { z } from 'zod';
import { RolUsuario } from '@prisma/client';

export const crearOperadorSchema = z.object({
  body: z.object({
    nombre: z
      .string({ required_error: 'El nombre del operador es obligatorio' })
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres'),
    email: z
      .string({ required_error: 'El correo electrónico es obligatorio' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(6, 'La contraseña debe tener al menos 6 caracteres'),
    rol: z.nativeEnum(RolUsuario).default(RolUsuario.OPERADOR),
  }),
});

export const toggleEstadoUsuarioSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de usuario inválido'),
  }),
  body: z.object({
    activo: z.boolean(),
  }),
});

export const actualizarNegocioSchema = z.object({
  body: z.object({
    nombreComercial: z.string().trim().min(2).max(100).optional(),
    telefonoYape: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El número Yape/Plin debe tener 9 dígitos y empezar con 9')
      .nullable()
      .optional(),
    titularYape: z.string().trim().max(100).nullable().optional(),
    ttlMinutosDefault: z.number().int().min(10).max(1440).optional(),
  }),
});

export type CrearOperadorInput = z.infer<typeof crearOperadorSchema>['body'];
export type ActualizarNegocioInput = z.infer<typeof actualizarNegocioSchema>['body'];
