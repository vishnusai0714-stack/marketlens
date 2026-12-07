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

const tagNameSchema = z.string().trim().min(1).max(80);

const tagListSchema = z
  .array(tagNameSchema)
  .max(30, 'Add no more than 30 tags')
  .transform((values) => [...new Set(values.map((v) => v.toLowerCase()))]);

const sourceUrlSchema = z
  .string()
  .trim()
  .min(4, 'Source URL is required')
  .max(2048, 'Source URL must be 2048 characters or fewer')
  .url('Enter a valid URL, e.g. https://example.com/article');

const sourceTitleSchema = z
  .string()
  .trim()
  .min(2, 'Source title must be at least 2 characters')
  .max(300, 'Source title must be 300 characters or fewer');

const sourceExcerptSchema = z
  .string()
  .trim()
  .max(5000, 'Source excerpt must be 5000 characters or fewer')
  .optional();

const categoryEnum = z.enum([
  'BUSINESS_STRATEGY',
  'PRICING',
  'PRODUCTS',
  'MARKETING',
  'TECHNOLOGY',
  'CUSTOMER_EXPERIENCE',
  'MARKET_POSITION',
  'GENERAL_RESEARCH',
]);

const confidenceEnum = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const verificationEnum = z.enum(['UNVERIFIED', 'VERIFIED', 'DISPUTED']);

const originEnum = z.enum(['HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED']);

const researchNoteFields = {
  title: titleSchema,
  description: descriptionSchema,
  category: categoryEnum,
  confidence: confidenceEnum.default('MEDIUM'),
  verification: verificationEnum.default('UNVERIFIED'),
  origin: originEnum.default('HUMAN_RESEARCH'),
  tags: tagListSchema.default([]),
  competitorId: z.string().trim().min(5).max(64),
};

const optionalResearchNoteFields = {
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  category: categoryEnum.optional(),
  confidence: confidenceEnum.optional(),
  verification: verificationEnum.optional(),
  origin: originEnum.optional(),
  tags: tagListSchema.optional(),
  competitorId: z.string().trim().min(5).max(64).optional(),
};

export const createResearchNoteSchema = z.object({ ...researchNoteFields }).strict();

export const updateResearchNoteSchema = z
  .object({ ...optionalResearchNoteFields })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const createResearchEvidenceSchema = z
  .object({
    sourceUrl: sourceUrlSchema,
    sourceTitle: sourceTitleSchema,
    sourceExcerpt: sourceExcerptSchema,
    competitorId: z.string().trim().min(5).max(64),
    noteId: z.string().trim().min(5).max(64).optional(),
  })
  .strict();

export const updateResearchEvidenceSchema = z
  .object({
    sourceUrl: sourceUrlSchema.optional(),
    sourceTitle: sourceTitleSchema.optional(),
    sourceExcerpt: sourceExcerptSchema,
    noteId: z.string().trim().min(5).max(64).optional().nullable(),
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

export const researchNoteListQuerySchema = z.object({
  search: optionalQueryText(120),
  category: categoryEnum.optional(),
  confidence: confidenceEnum.optional(),
  verification: verificationEnum.optional(),
  origin: originEnum.optional(),
  competitorId: optionalQueryText(64),
  tag: optionalQueryText(80),
  sort: z.enum(['title', 'createdAt', 'updatedAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const researchEvidenceListQuerySchema = z.object({
  search: optionalQueryText(120),
  competitorId: optionalQueryText(64),
  noteId: optionalQueryText(64),
  sort: z.enum(['sourceTitle', 'collectedAt', 'createdAt']).default('collectedAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const researchActivityListQuerySchema = z.object({
  competitorId: optionalQueryText(64),
  noteId: optionalQueryText(64),
  type: z
    .enum([
      'NOTE_CREATED',
      'NOTE_UPDATED',
      'NOTE_DELETED',
      'EVIDENCE_ADDED',
      'EVIDENCE_UPDATED',
      'EVIDENCE_REMOVED',
      'ATTACHMENT_ADDED',
      'ATTACHMENT_REMOVED',
      'VERIFICATION_CHANGED',
      'CONFIDENCE_CHANGED',
    ])
    .optional(),
  sort: z.enum(['createdAt']).default('createdAt'),
  order: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
});

export const researchIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export const researchAttachmentUploadSchema = z.object({
  noteId: z.string().trim().min(5).max(64),
});

const attachmentIdSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export const researchAttachmentIdSchema = attachmentIdSchema;

export type CreateResearchNoteInput = z.infer<typeof createResearchNoteSchema>;
export type UpdateResearchNoteInput = z.infer<typeof updateResearchNoteSchema>;
export type ResearchNoteListQuery = z.infer<typeof researchNoteListQuerySchema>;
export type CreateResearchEvidenceInput = z.infer<typeof createResearchEvidenceSchema>;
export type UpdateResearchEvidenceInput = z.infer<typeof updateResearchEvidenceSchema>;
export type ResearchEvidenceListQuery = z.infer<typeof researchEvidenceListQuerySchema>;
export type ResearchActivityListQuery = z.infer<typeof researchActivityListQuerySchema>;
export type ResearchIdParam = z.infer<typeof researchIdParamSchema>;
export type ResearchAttachmentUploadInput = z.infer<typeof researchAttachmentUploadSchema>;
export type ResearchAttachmentId = z.infer<typeof researchAttachmentIdSchema>;