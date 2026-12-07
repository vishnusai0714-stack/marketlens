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

const statusEnum = z.enum([
  'IDENTIFIED',
  'UNDER_EVALUATION',
  'VALIDATED',
  'IN_PROGRESS',
  'CAPTURED',
  'REJECTED',
]);

const confidenceEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const competitorIdSchema = z.string().trim().min(5).max(64);

const opportunityFields = {
  title: titleSchema,
  description: descriptionSchema,
  marketProblem: z
    .string()
    .trim()
    .min(10, 'Market problem must be at least 10 characters')
    .max(10000, 'Market problem must be 10000 characters or fewer'),
  proposedOpportunity: z
    .string()
    .trim()
    .min(10, 'Proposed opportunity must be at least 10 characters')
    .max(10000, 'Proposed opportunity must be 10000 characters or fewer'),
  industryId: z.string().trim().min(5).max(64),
  status: statusEnum.default('IDENTIFIED'),
  confidence: confidenceEnum.default('MEDIUM'),
  competitorIds: z.array(competitorIdSchema).max(20, 'Link no more than 20 competitors').default([]),
};

const optionalOpportunityFields = {
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  marketProblem: opportunityFields.marketProblem.optional(),
  proposedOpportunity: opportunityFields.proposedOpportunity.optional(),
  industryId: z.string().trim().min(5).max(64).optional(),
  status: statusEnum.optional(),
  confidence: confidenceEnum.optional(),
  competitorIds: z
    .array(competitorIdSchema)
    .max(20, 'Link no more than 20 competitors')
    .optional(),
};

const optionalQueryText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
    z.string().trim().max(max).optional(),
  );

export const createOpportunitySchema = z
  .object({ ...opportunityFields })
  .strict();

export const updateOpportunitySchema = z
  .object({ ...optionalOpportunityFields })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const opportunityListQuerySchema = z.object({
  search: optionalQueryText(120),
  industryId: optionalQueryText(64),
  status: statusEnum.optional(),
  confidence: confidenceEnum.optional(),
  competitorId: optionalQueryText(64),
  sort: z
    .enum(['title', 'status', 'confidence', 'score', 'createdAt', 'updatedAt'])
    .default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const opportunityIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CreateOpportunityInput = z.infer<typeof createOpportunitySchema>;
export type UpdateOpportunityInput = z.infer<typeof updateOpportunitySchema>;
export type OpportunityListQuery = z.infer<typeof opportunityListQuerySchema>;
export type OpportunityIdParam = z.infer<typeof opportunityIdParamSchema>;
