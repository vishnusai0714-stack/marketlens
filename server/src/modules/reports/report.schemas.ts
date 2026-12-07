import { z } from 'zod';

export const reportTypeEnum = z.enum([
  'COMPETITORS',
  'COMPARISON',
  'RESEARCH',
  'MARKET_TRENDS',
  'OPPORTUNITIES',
  'MARKET_INTELLIGENCE',
]);

export const reportFormatEnum = z.enum(['PDF', 'CSV']);

export const createReportSchema = z
  .object({
    type: reportTypeEnum,
    format: reportFormatEnum,
    title: z.string().trim().min(1).max(200).optional(),
  })
  .strict();

export const reportIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
export type ReportType = z.infer<typeof reportTypeEnum>;
export type ReportFormat = z.infer<typeof reportFormatEnum>;
