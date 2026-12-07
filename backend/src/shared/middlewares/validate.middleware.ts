import { Request, Response, NextFunction } from 'express';
import { AnyZodObject, ZodError, ZodTypeAny } from 'zod';

interface ValidationSchemas {
  body?: AnyZodObject;
  query?: AnyZodObject;
  params?: AnyZodObject;
}

type SchemaInput = AnyZodObject | ValidationSchemas;

function isZodSchema(input: SchemaInput): input is AnyZodObject {
  return typeof (input as ZodTypeAny).parseAsync === 'function';
}

export const validate = (schemaInput: SchemaInput) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (isZodSchema(schemaInput)) {
        const parsed = await schemaInput.parseAsync({
          body: req.body,
          query: req.query,
          params: req.params,
        });
        if (parsed.body !== undefined) req.body = parsed.body;
        if (parsed.query !== undefined) req.query = parsed.query;
        if (parsed.params !== undefined) req.params = parsed.params;
      } else {
        if (schemaInput.params) {
          req.params = await schemaInput.params.parseAsync(req.params);
        }
        if (schemaInput.query) {
          req.query = await schemaInput.query.parseAsync(req.query);
        }
        if (schemaInput.body) {
          req.body = await schemaInput.body.parseAsync(req.body);
        }
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const erroresFormateados = error.errors.map((err) => ({
          campo: err.path.join('.'),
          mensaje: err.message,
        }));

        res.status(400).json({
          ok: false,
          mensaje: 'Los datos enviados tienen errores de validación.',
          errores: erroresFormateados,
        });
        return;
      }
      next(error);
    }
  };
};