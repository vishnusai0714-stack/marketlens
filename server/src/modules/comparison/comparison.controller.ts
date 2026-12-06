import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import { comparisonQuerySchema } from './comparison.schemas.js';
import { compareCompetitors } from './comparison.service.js';

export const compare = asyncHandler(async (req: Request, res: Response) => {
  const { ids } = parseInput(comparisonQuerySchema, req.query);
  const comparison = await compareCompetitors(ids);
  res.json({ data: comparison });
});
