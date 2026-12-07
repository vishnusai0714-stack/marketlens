import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import {
  defaultWeights,
  type CalculateScoreInput,
  type UpdateScoringInputsInput,
} from './opportunity-scoring.schemas.js';

export interface ScoreBreakdown {
  marketDemand: number;
  competitiveIntensity: number;
  marketGap: number;
  growthPotential: number;
  evidenceConfidence: number;
  weights: {
    marketDemand: number;
    competitiveIntensity: number;
    marketGap: number;
    growthPotential: number;
    evidenceConfidence: number;
  };
  overallScore: number;
  potential: 'LOW' | 'MEDIUM' | 'HIGH';
  explanation: string;
}

export interface ScoreResult {
  id: string;
  opportunityId: string;
  overallScore: number;
  potential: string;
  breakdown: ScoreBreakdown;
  calculatedAt: string;
}

const DIMENSIONS = [
  'marketDemand',
  'competitiveIntensity',
  'marketGap',
  'growthPotential',
  'evidenceConfidence',
] as const;

type Dimension = (typeof DIMENSIONS)[number];

function resolveWeights(
  provided: Record<string, number> | undefined,
): Record<Dimension, number> {
  const weights: Record<Dimension, number> = { ...defaultWeights };
  if (provided) {
    for (const dim of DIMENSIONS) {
      const value = provided[dim];
      if (typeof value === 'number' && !Number.isNaN(value)) {
        weights[dim] = value;
      }
    }
  }
  return weights;
}

function categorize(overallScore: number): 'LOW' | 'MEDIUM' | 'HIGH' {
  if (overallScore >= 70) return 'HIGH';
  if (overallScore >= 40) return 'MEDIUM';
  return 'LOW';
}

function explain(breakdown: ScoreBreakdown): string {
  const { overallScore, potential, weights } = breakdown;
  const sorted = DIMENSIONS.map((dim) => ({
    dim,
    value: breakdown[dim as keyof ScoreBreakdown] as number,
    weight: weights[dim as keyof typeof weights] as number,
  })).sort((a, b) => b.value - a.value);

  const top = sorted[0]!;
  const bottom = sorted[sorted.length - 1]!;

  return `The opportunity scored ${overallScore}/100 (${potential} potential). ${top.dim.replace(/([A-Z])/g, ' $1').toLowerCase()} is the strongest factor (${top.value}/10, weight ${top.weight}%), while ${bottom.dim.replace(/([A-Z])/g, ' $1').toLowerCase()} is the weakest (${bottom.value}/10). Scores combine weighted dimension ratings into a deterministic 0-100 result; the same inputs always produce the same score.`;
}

function calculate(
  inputs: Record<Dimension, number>,
  weights: Record<Dimension, number>,
): ScoreBreakdown {
  const totalWeight = DIMENSIONS.reduce((sum, dim) => sum + weights[dim], 0);
  const weightedSum = DIMENSIONS.reduce(
    (sum, dim) => sum + inputs[dim] * weights[dim],
    0,
  );
  const overallScore = Math.round((weightedSum / totalWeight) * 10);

  const breakdown: ScoreBreakdown = {
    marketDemand: inputs.marketDemand,
    competitiveIntensity: inputs.competitiveIntensity,
    marketGap: inputs.marketGap,
    growthPotential: inputs.growthPotential,
    evidenceConfidence: inputs.evidenceConfidence,
    weights,
    overallScore,
    potential: categorize(overallScore),
    explanation: '',
  };
  breakdown.explanation = explain(breakdown);
  return breakdown;
}

export async function calculateScore(
  input: CalculateScoreInput,
): Promise<ScoreResult> {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: input.opportunityId },
    select: { id: true },
  });
  if (!opportunity) throw AppError.notFound('Opportunity not found');

  const dimensions: Record<Dimension, number> = {
    marketDemand: input.marketDemand,
    competitiveIntensity: input.competitiveIntensity,
    marketGap: input.marketGap,
    growthPotential: input.growthPotential,
    evidenceConfidence: input.evidenceConfidence,
  };
  const weights = resolveWeights(input.weights);
  const breakdown = calculate(dimensions, weights);

  const record = await prisma.$transaction(async (tx) => {
    const score = await tx.opportunityScore.create({
      data: {
        opportunityId: input.opportunityId,
        marketDemand: breakdown.marketDemand,
        competitiveIntensity: breakdown.competitiveIntensity,
        marketGap: breakdown.marketGap,
        growthPotential: breakdown.growthPotential,
        evidenceConfidence: breakdown.evidenceConfidence,
        overallScore: breakdown.overallScore,
        potential: breakdown.potential,
        weights: breakdown.weights as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.opportunity.update({
      where: { id: input.opportunityId },
      data: {
        score: breakdown.overallScore,
        scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
      },
    });

    return score;
  });

  return {
    id: record.id,
    opportunityId: record.opportunityId,
    overallScore: record.overallScore,
    potential: record.potential,
    breakdown,
    calculatedAt: record.calculatedAt.toISOString(),
  };
}

export async function updateScoringInputs(
  id: string,
  input: UpdateScoringInputsInput,
): Promise<ScoreResult> {
  const score =
    (await prisma.opportunityScore.findUnique({
      where: { id },
      select: {
        id: true,
        opportunityId: true,
        marketDemand: true,
        competitiveIntensity: true,
        marketGap: true,
        growthPotential: true,
        evidenceConfidence: true,
        weights: true,
      },
    })) ??
    (await prisma.opportunityScore.findFirst({
      where: { opportunityId: id },
      select: {
        id: true,
        opportunityId: true,
        marketDemand: true,
        competitiveIntensity: true,
        marketGap: true,
        growthPotential: true,
        evidenceConfidence: true,
        weights: true,
      },
      orderBy: { calculatedAt: 'desc' },
    }));
  if (!score) throw AppError.notFound('Opportunity score not found');

  const dimensions: Record<Dimension, number> = {
    marketDemand: input.marketDemand ?? score.marketDemand,
    competitiveIntensity: input.competitiveIntensity ?? score.competitiveIntensity,
    marketGap: input.marketGap ?? score.marketGap,
    growthPotential: input.growthPotential ?? score.growthPotential,
    evidenceConfidence: input.evidenceConfidence ?? score.evidenceConfidence,
  };

  const existingWeights = (score.weights as Record<Dimension, number> | null) ??
    defaultWeights;
  const weights = resolveWeights(input.weights ?? existingWeights);

  const breakdown = calculate(dimensions, weights);

  const record = await prisma.$transaction(async (tx) => {
    const updated = await tx.opportunityScore.update({
      where: { id: score.id },
      data: {
        marketDemand: breakdown.marketDemand,
        competitiveIntensity: breakdown.competitiveIntensity,
        marketGap: breakdown.marketGap,
        growthPotential: breakdown.growthPotential,
        evidenceConfidence: breakdown.evidenceConfidence,
        overallScore: breakdown.overallScore,
        potential: breakdown.potential,
        weights: breakdown.weights as unknown as Prisma.InputJsonValue,
      },
    });

    await tx.opportunity.update({
      where: { id: score.opportunityId },
      data: {
        score: breakdown.overallScore,
        scoreBreakdown: breakdown as unknown as Prisma.InputJsonValue,
      },
    });

    return updated;
  });

  return {
    id: record.id,
    opportunityId: record.opportunityId,
    overallScore: record.overallScore,
    potential: record.potential,
    breakdown,
    calculatedAt: record.calculatedAt.toISOString(),
  };
}

export async function getScoreBreakdown(id: string): Promise<ScoreResult> {
  const score =
    (await prisma.opportunityScore.findUnique({ where: { id } })) ??
    (await prisma.opportunityScore.findFirst({
      where: { opportunityId: id },
      orderBy: { calculatedAt: 'desc' },
    }));
  if (!score) throw AppError.notFound('Opportunity score not found');

  const weights = (score.weights as Record<Dimension, number> | null) ??
    defaultWeights;
  const breakdown: ScoreBreakdown = {
    marketDemand: score.marketDemand,
    competitiveIntensity: score.competitiveIntensity,
    marketGap: score.marketGap,
    growthPotential: score.growthPotential,
    evidenceConfidence: score.evidenceConfidence,
    weights,
    overallScore: score.overallScore,
    potential: score.potential,
    explanation: '',
  };
  breakdown.explanation = explain(breakdown);

  return {
    id: score.id,
    opportunityId: score.opportunityId,
    overallScore: score.overallScore,
    potential: score.potential,
    breakdown,
    calculatedAt: score.calculatedAt.toISOString(),
  };
}

export async function getScoreHistory(opportunityId: string): Promise<ScoreResult[]> {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { id: true },
  });
  if (!opportunity) throw AppError.notFound('Opportunity not found');

  const records = await prisma.opportunityScore.findMany({
    where: { opportunityId },
    orderBy: { calculatedAt: 'desc' },
  });

  const weightsDefault = defaultWeights;
  return records.map((record) => {
    const weights = (record.weights as Record<Dimension, number> | null) ??
      weightsDefault;
    const breakdown: ScoreBreakdown = {
      marketDemand: record.marketDemand,
      competitiveIntensity: record.competitiveIntensity,
      marketGap: record.marketGap,
      growthPotential: record.growthPotential,
      evidenceConfidence: record.evidenceConfidence,
      weights,
      overallScore: record.overallScore,
      potential: record.potential,
      explanation: '',
    };
    breakdown.explanation = explain(breakdown);
    return {
      id: record.id,
      opportunityId: record.opportunityId,
      overallScore: record.overallScore,
      potential: record.potential,
      breakdown,
      calculatedAt: record.calculatedAt.toISOString(),
    };
  });
}
