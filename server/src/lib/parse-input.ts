import type { z } from 'zod';
import { AppError } from './app-error.js';
import type { ErrorDetail } from './app-error.js';

/**
 * Parses untrusted input with a Zod schema and converts failures into the
 * application's consistent 422 error shape.
 */
export function parseInput<TSchema extends z.ZodType>(
  schema: TSchema,
  input: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(input);

  if (!result.success) {
    const details: ErrorDetail[] = result.error.issues.map((issue) => ({
      path: issue.path.join('.') || 'body',
      message: issue.message,
    }));
    throw AppError.validation(details);
  }

  return result.data;
}
