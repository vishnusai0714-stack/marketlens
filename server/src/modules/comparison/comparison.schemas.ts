import { z } from 'zod';

export const MAX_COMPARISON_COMPETITORS = 20;

const competitorIdSchema = z
  .string()
  .trim()
  .min(5, 'Competitor IDs must be at least 5 characters')
  .max(64, 'Competitor IDs must be 64 characters or fewer');

/**
 * Accepts `?ids=a,b` or repeated `?ids=a&ids=b` parameters and normalises them
 * into a unique, bounded list. Path-level failures surface as `ids` details.
 */
export const comparisonQuerySchema = z.object({
  ids: z.preprocess(
    (value) => {
      const raw = Array.isArray(value) ? value : [value];
      const ids = raw
        .filter((item): item is string => typeof item === 'string')
        .flatMap((item) => item.split(','))
        .map((item) => item.trim())
        .filter(Boolean);
      return [...new Set(ids)];
    },
    z
      .array(competitorIdSchema)
      .min(1, 'Select at least one competitor to compare')
      .max(
        MAX_COMPARISON_COMPETITORS,
        `Compare at most ${MAX_COMPARISON_COMPETITORS} competitors at once`,
      ),
  ),
});

export type ComparisonQuery = z.infer<typeof comparisonQuerySchema>;
