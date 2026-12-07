import { z } from 'zod';

export const crearSesionLiveSchema = z.object({
  body: z.object({
    titulo: z
      .string({ required_error: 'El título del Live es obligatorio' })
      .trim()
      .min(3, 'El título debe tener al menos 3 caracteres')
      .max(120),
    plataforma: z
      .enum(['TIKTOK', 'FACEBOOK', 'INSTAGRAM', 'MULTISTREAM'])
      .default('TIKTOK'),
    ttlMinutos: z
      .number()
      .int()
      .min(1, 'Mínimo 1 minuto')
      .max(1440, 'Máximo 1440 minutos')
      .optional(),
    iniciarAhora: z.boolean().default(true),
  }),
});

export const sesionIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid('ID de sesión Live inválido'),
  }),
});

export type CrearSesionLiveInput = z.infer<typeof crearSesionLiveSchema>['body'];