import { z } from 'zod';

const varianteInicialSchema = z.object({
  talla: z.string().trim().min(1).default('ÚNICA'),
  color: z.string().trim().min(1).default('ESTÁNDAR'),
  stockDisponible: z
    .number()
    .int('El stock debe ser un número entero')
    .min(0, 'El stock no puede ser negativo'),
});

export const crearProductoSchema = z.object({
  body: z.object({
    codigoCorto: z
      .string({ required_error: 'El código corto (ej. A1, P05) es obligatorio' })
      .trim()
      .toUpperCase()
      .min(1, 'Ingresa un código corto')
      .max(15, 'El código corto debe tener máximo 15 caracteres'),
    nombre: z
      .string({ required_error: 'El nombre del producto es obligatorio' })
      .trim()
      .min(2, 'El nombre debe tener al menos 2 caracteres')
      .max(120),
    precioBase: z
      .number({ required_error: 'El precio es obligatorio' })
      .positive('El precio debe ser mayor a S/ 0.00'),
    imagenUrl: z.string().nullable().optional(),
    variantes: z
      .array(varianteInicialSchema)
      .min(1, 'Debes agregar al menos una variante o stock inicial'),
  }),
});

export const actualizarProductoSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de producto inválido'),
  }),
  body: z.object({
    codigoCorto: z.string().trim().toUpperCase().min(1).max(15).optional(),
    nombre: z.string().trim().min(2).max(120).optional(),
    precioBase: z.number().positive('El precio debe ser mayor a 0').optional(),
    imagenUrl: z.string().nullable().optional(),
    activo: z.boolean().optional(),
  }),
});

export const productoIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de producto inválido'),
  }),
});

export const agregarVarianteSchema = z.object({
  params: z.object({
    productoId: z.string().uuid('ID de producto inválido'),
  }),
  body: z.object({
    talla: z.string().trim().min(1).default('ÚNICA'),
    color: z.string().trim().min(1).default('ESTÁNDAR'),
    stockDisponible: z.number().int().min(0, 'El stock inicial no puede ser negativo'),
  }),
});

export const ajustarStockSchema = z.object({
  params: z.object({
    varianteId: z.string().uuid('ID de variante inválido'),
  }),
  body: z.object({
    delta: z
      .number({ required_error: 'Indica la cantidad a sumar o restar' })
      .int('La cantidad debe ser entera')
      .refine((val) => val !== 0, 'El ajuste de stock no puede ser 0'),
  }),
});

export type CrearProductoInput = z.infer<typeof crearProductoSchema>['body'];
export type ActualizarProductoInput = z.infer<typeof actualizarProductoSchema>['body'];
export type AgregarVarianteInput = z.infer<typeof agregarVarianteSchema>['body'];