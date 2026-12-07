import { z } from 'zod';

const titleSchema = z
  .string()
  .trim()
  .min(2, 'Title must be at least 2 characters')
  .max(200, 'Title must be 200 characters or fewer');

const descriptionSchema = z
  .string()
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(10000, 'Description must be 10000 characters or fewer');

const sourceUrlSchema = z
  .string()
  .trim()
  .min(4, 'Source URL is required')
  .max(2048, 'Source URL must be 2048 characters or fewer')
  .url('Enter a valid URL, e.g. https://example.com/article')
  .optional()
  .nullable();

const sourceTitleSchema = z
  .string()
  .trim()
  .min(2, 'Source title must be at least 2 characters')
  .max(300, 'Source title must be 300 characters or fewer')
  .optional()
  .nullable();

const statusEnum = z.enum(['EMERGING', 'GROWING', 'STABLE', 'DECLINING']);

const originEnum = z.enum(['HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED']);

const confidenceEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const verificationEnum = z.enum(['UNVERIFIED', 'VERIFIED', 'DISPUTED']);

const competitorIdSchema = z.string().trim().min(5).max(64);

const marketTrendFields = {
  title: titleSchema,
  description: descriptionSchema,
  industryId: z.string().trim().min(5).max(64),
  category: z.string().trim().min(1).max(120),
  status: statusEnum.default('EMERGING'),
  origin: originEnum.default('HUMAN_RESEARCH'),
  confidence: confidenceEnum.default('MEDIUM'),
  verification: verificationEnum.default('UNVERIFIED'),
  sourceUrl: sourceUrlSchema,
  sourceTitle: sourceTitleSchema,
  competitorIds: z.array(competitorIdSchema).max(20, 'Associate no more than 20 competitors').default([]),
};

const optionalMarketTrendFields = {
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  industryId: z.string().trim().min(5).max(64).optional(),
  category: z.string().trim().min(1).max(120).optional(),
  status: statusEnum.optional(),
  origin: originEnum.optional(),
  confidence: confidenceEnum.optional(),
  verification: verificationEnum.optional(),
  sourceUrl: sourceUrlSchema,
  sourceTitle: sourceTitleSchema,
  competitorIds: z.array(competitorIdSchema).max(20, 'Associate no more than 20 competitors').optional(),
};

const optionalQueryText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().max(max).optional(),
  );

export const createMarketTrendSchema = z
  .object({ ...marketTrendFields })
  .strict();

export const updateMarketTrendSchema = z
  .object({ ...optionalMarketTrendFields })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const marketTrendListQuerySchema = z.object({
  search: optionalQueryText(120),
  industryId: optionalQueryText(64),
  category: optionalQueryText(120),
  status: statusEnum.optional(),
  origin: originEnum.optional(),
  confidence: confidenceEnum.optional(),
  verification: verificationEnum.optional(),
  competitorId: optionalQueryText(64),
  sort: z
    .enum(['title', 'category', 'status', 'firstObserved', 'lastUpdated'])
    .default('lastUpdated'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const marketTrendIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CreateMarketTrendInput = z.infer<typeof createMarketTrendSchema>;
export type UpdateMarketTrendInput = z.infer<typeof updateMarketTrendSchema>;
export type MarketTrendListQuery = z.infer<typeof marketTrendListQuerySchema>;
export type MarketTrendIdParam = z.infer<typeof marketTrendIdParamSchema>;
