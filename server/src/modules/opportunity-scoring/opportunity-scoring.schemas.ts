import { z } from 'zod';

const scoreDimensionSchema = z
  .number()
  .int()
  .min(1, 'Score must be between 1 and 10')
  .max(10, 'Score must be between 1 and 10');

const weightSchema = z
  .number()
  .min(0, 'Weight must be zero or greater')
  .max(100, 'Weight must be 100 or less');

const defaultWeights = {
  marketDemand: 20,
  competitiveIntensity: 20,
  marketGap: 20,
  growthPotential: 20,
  evidenceConfidence: 20,
};

export const calculateScoreSchema = z
  .object({
    opportunityId: z.string().trim().min(5).max(64),
    marketDemand: scoreDimensionSchema.default(5),
    competitiveIntensity: scoreDimensionSchema.default(5),
    marketGap: scoreDimensionSchema.default(5),
    growthPotential: scoreDimensionSchema.default(5),
    evidenceConfidence: scoreDimensionSchema.default(5),
    weights: z
      .object({
        marketDemand: weightSchema.default(20),
        competitiveIntensity: weightSchema.default(20),
        marketGap: weightSchema.default(20),
        growthPotential: weightSchema.default(20),
        evidenceConfidence: weightSchema.default(20),
      })
      .default(defaultWeights)
      .refine(
        (weights) =>
          Object.values(weights).reduce((sum, w) => sum + w, 0) > 0,
        'Total weight must be greater than zero',
      ),
  })
  .strict();

export const updateScoringInputsSchema = z
  .object({
    marketDemand: scoreDimensionSchema.optional(),
    competitiveIntensity: scoreDimensionSchema.optional(),
    marketGap: scoreDimensionSchema.optional(),
    growthPotential: scoreDimensionSchema.optional(),
    evidenceConfidence: scoreDimensionSchema.optional(),
    weights: z
      .object({
        marketDemand: weightSchema.optional(),
        competitiveIntensity: weightSchema.optional(),
        marketGap: weightSchema.optional(),
        growthPotential: weightSchema.optional(),
        evidenceConfidence: weightSchema.optional(),
      })
      .optional()
      .refine(
        (weights) => {
          if (!weights) return true;
          const values = Object.values(weights).filter((w) => w !== undefined);
          if (values.length === 0) return true;
          return values.reduce((sum, w) => sum + w, 0) > 0;
        },
        'Total weight must be greater than zero',
      ),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const scoringIdParamSchema = z.object({
  id: z.string().trim().min(5).max(64),
});

export type CalculateScoreInput = z.infer<typeof calculateScoreSchema>;
export type UpdateScoringInputsInput = z.infer<typeof updateScoringInputsSchema>;
export type ScoringIdParam = z.infer<typeof scoringIdParamSchema>;

export { defaultWeights };
