import { z } from 'zod';

export const registerSchema = z.object({
  body: z.object({
    nombreComercial: z
      .string({ required_error: 'El nombre comercial es obligatorio' })
      .trim()
      .min(2, 'El nombre comercial debe tener al menos 2 caracteres')
      .max(100, 'El nombre comercial es demasiado largo'),
    nombreUsuario: z
      .string({ required_error: 'Tu nombre es obligatorio' })
      .trim()
      .min(2, 'Tu nombre debe tener al menos 2 caracteres')
      .max(80, 'Tu nombre es demasiado largo'),
    email: z
      .string({ required_error: 'El correo electrónico es obligatorio' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(6, 'La contraseña debe tener al menos 6 caracteres'),
    telefonoYape: z
      .string()
      .trim()
      .regex(/^9\d{8}$/, 'El número de Yape debe tener 9 dígitos y empezar con 9')
      .optional()
      .or(z.literal('')),
    titularYape: z
      .string()
      .trim()
      .max(100, 'El nombre del titular es demasiado largo')
      .optional()
      .or(z.literal('')),
    ttlMinutosDefault: z
      .number()
      .int('Debe ser un número entero')
      .min(10, 'El tiempo mínimo de reserva es 10 minutos')
      .max(1440, 'El tiempo máximo de reserva es 24 horas (1440 min)')
      .optional()
      .default(60),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'El correo electrónico es obligatorio' })
      .trim()
      .toLowerCase()
      .email('Ingresa un correo electrónico válido'),
    password: z
      .string({ required_error: 'La contraseña es obligatoria' })
      .min(1, 'Ingresa tu contraseña'),
  }),
});

export type RegisterInput = z.infer<typeof registerSchema>['body'];
export type LoginInput = z.infer<typeof loginSchema>['body'];