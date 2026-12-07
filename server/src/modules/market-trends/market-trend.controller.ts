import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  createMarketTrendSchema,
  marketTrendIdParamSchema,
  marketTrendListQuerySchema,
  updateMarketTrendSchema,
} from './market-trend.schemas.js';
import {
  createMarketTrend,
  deleteMarketTrend,
  getMarketTrend,
  listMarketTrends,
  updateMarketTrend,
  getTrendStats,
} from './market-trend.service.js';

export const listTrends = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(marketTrendListQuerySchema, req.query);
  const result = await listMarketTrends(query);
  res.json(result);
});

export const getTrend = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(marketTrendIdParamSchema, req.params);
  const trend = await getMarketTrend(id);
  res.json({ data: trend });
});

export const createTrend = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createMarketTrendSchema, req.body);
  const trend = await createMarketTrend(input);
  res.status(201).json({ data: trend });
});

export const updateTrend = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(marketTrendIdParamSchema, req.params);
  const input = parseInput(updateMarketTrendSchema, req.body);
  const trend = await updateMarketTrend(id, input);
  res.json({ data: trend });
});

export const removeTrend = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(marketTrendIdParamSchema, req.params);
  await deleteMarketTrend(id);
  res.status(204).send();
});

export const getTrendsStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await getTrendStats();
  res.json({ data: stats });
});
