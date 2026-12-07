import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  calculateScoreSchema,
  scoringIdParamSchema,
  updateScoringInputsSchema,
} from './opportunity-scoring.schemas.js';
import {
  calculateScore,
  getScoreBreakdown,
  getScoreHistory as svcGetScoreHistory,
  updateScoringInputs,
} from './opportunity-scoring.service.js';

export const scoreOpportunity = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(calculateScoreSchema, req.body);
  const result = await calculateScore(input);
  res.json({ data: result });
});

export const updateScoreInputs = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(scoringIdParamSchema, req.params);
  const input = parseInput(updateScoringInputsSchema, req.body);
  const result = await updateScoringInputs(id, input);
  res.json({ data: result });
});

export const getScore = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(scoringIdParamSchema, req.params);
  const result = await getScoreBreakdown(id);
  res.json({ data: result });
});

export const getScoreHistory = asyncHandler(async (req: Request, res: Response) => {
  const { id: opportunityId } = parseInput(scoringIdParamSchema, req.params);
  const history = await svcGetScoreHistory(opportunityId);
  res.json({ data: history });
});
