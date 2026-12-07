import { z } from 'zod';

const statusEnum = z.enum(['EMERGING', 'GROWING', 'STABLE', 'DECLINING']);
const confidenceEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const observationDateSchema = z
  .preprocess(
    (value) => (typeof value === 'string' ? new Date(value) : value),
    z.date(),
  )
  .refine((date) => !isNaN(date.getTime()), 'Observation date must be a valid date');

const notesSchema = z
  .string()
  .trim()
  .max(5000, 'Observation notes must be 5000 characters or fewer')
  .optional()
  .nullable();

const evidenceUrlSchema = z
  .string()
  .trim()
  .max(2048, 'Evidence URL must be 2048 characters or fewer')
  .url('Enter a valid URL, e.g. https://example.com/article')
  .optional()
  .nullable();

const evidenceTitleSchema = z
  .string()
  .trim()
  .min(2, 'Evidence title must be at least 2 characters')
  .max(300, 'Evidence title must be 300 characters or fewer')
  .optional()
  .nullable();

export const createTrendObservationSchema = z
  .object({
    trendId: z.string().trim().min(5).max(64),
    observedAt: observationDateSchema.default(() => new Date()),
    status: statusEnum,
    confidence: confidenceEnum.default('MEDIUM'),
    notes: notesSchema,
    evidenceUrl: evidenceUrlSchema,
    evidenceTitle: evidenceTitleSchema,
  })
  .strict();

export const updateTrendObservationSchema = z
  .object({
    observedAt: observationDateSchema.optional(),
    status: statusEnum.optional(),
    confidence: confidenceEnum.optional(),
    notes: notesSchema,
    evidenceUrl: evidenceUrlSchema,
    evidenceTitle: evidenceTitleSchema,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

const optionalQueryText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().max(max).optional(),
  );

export const trendObservationListQuerySchema = z.object({
  trendId: optionalQueryText(64),
  status: statusEnum.optional(),
  confidence: confidenceEnum.optional(),
  sort: z.enum(['observedAt']).default('observedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const trendObservationIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CreateTrendObservationInput = z.infer<
  typeof createTrendObservationSchema
>;
export type UpdateTrendObservationInput = z.infer<
  typeof updateTrendObservationSchema
>;
export type TrendObservationListQuery = z.infer<
  typeof trendObservationListQuerySchema
>;
export type TrendObservationIdParam = z.infer<typeof trendObservationIdParamSchema>;
