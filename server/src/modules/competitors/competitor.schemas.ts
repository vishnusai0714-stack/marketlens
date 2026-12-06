import { z } from 'zod';
import { dedupeTags, normalizeWebsite } from '../../lib/normalize.js';

const companyNameSchema = z
  .string()
  .trim()
  .min(2, 'Company name must be at least 2 characters')
  .max(120, 'Company name must be 120 characters or fewer');

const websiteSchema = z
  .string()
  .trim()
  .min(4, 'Website is required')
  .max(2048, 'Website must be 2048 characters or fewer')
  .transform((value, ctx) => {
    const normalized = normalizeWebsite(value);
    if (!normalized) {
      ctx.addIssue({
        code: 'custom',
        message: 'Enter a valid public URL, e.g. https://acme.com',
      });
      return z.NEVER;
    }
    return normalized;
  });

const industrySchema = z
  .string()
  .trim()
  .min(2, 'Industry must be at least 2 characters')
  .max(80, 'Industry must be 80 characters or fewer');

const locationSchema = z
  .string()
  .trim()
  .min(2, 'Location must be at least 2 characters')
  .max(120, 'Location must be 120 characters or fewer');

const descriptionSchema = z
  .string()
  .trim()
  .min(10, 'Description must be at least 10 characters')
  .max(3000, 'Description must be 3000 characters or fewer');

const tagNameSchema = z.string().trim().min(1).max(80);

const tagListSchema = z
  .array(tagNameSchema)
  .max(30, 'Add no more than 30 items')
  .transform((values) => dedupeTags(values));

const competitorFields = {
  name: companyNameSchema,
  website: websiteSchema,
  industry: industrySchema,
  location: locationSchema,
  description: descriptionSchema,
};

const optionalCompetitorFields = {
  name: companyNameSchema.optional(),
  website: websiteSchema.optional(),
  industry: industrySchema.optional(),
  location: locationSchema.optional(),
  description: descriptionSchema.optional(),
};

export const createCompetitorSchema = z
  .object({
    ...competitorFields,
    services: tagListSchema.default([]),
    technologies: tagListSchema.default([]),
  })
  .strict();

export const updateCompetitorSchema = z
  .object({
    ...optionalCompetitorFields,
    services: tagListSchema.optional(),
    technologies: tagListSchema.optional(),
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

export const competitorListQuerySchema = z.object({
  search: optionalQueryText(120),
  industry: optionalQueryText(80),
  service: optionalQueryText(80),
  technology: optionalQueryText(80),
  sort: z.enum(['name', 'createdAt', 'updatedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const extractFromUrlSchema = z.object({
  url: z
    .string()
    .trim()
    .min(4, 'URL is required')
    .max(2048, 'URL must be 2048 characters or fewer')
    .url('Enter a valid URL, e.g. https://acme.com'),
});

export const competitorIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CreateCompetitorInput = z.infer<typeof createCompetitorSchema>;
export type UpdateCompetitorInput = z.infer<typeof updateCompetitorSchema>;
export type CompetitorListQuery = z.infer<typeof competitorListQuerySchema>;
export type ExtractFromUrlInput = z.infer<typeof extractFromUrlSchema>;
