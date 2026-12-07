import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  createTrendObservationSchema,
  trendObservationIdParamSchema,
  trendObservationListQuerySchema,
  updateTrendObservationSchema,
} from './trend-observation.schemas.js';
import {
  createTrendObservation,
  deleteTrendObservation,
  getTrendObservation,
  getTrendHistory,
  listTrendObservations,
  updateTrendObservation,
} from './trend-observation.service.js';

export const listObservations = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(trendObservationListQuerySchema, req.query);
  const result = await listTrendObservations(query);
  res.json(result);
});

export const getObservation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(trendObservationIdParamSchema, req.params);
  const observation = await getTrendObservation(id);
  res.json({ data: observation });
});

export const createObservation = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createTrendObservationSchema, req.body);
  const observation = await createTrendObservation(input);
  res.status(201).json({ data: observation });
});

export const updateObservation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(trendObservationIdParamSchema, req.params);
  const input = parseInput(updateTrendObservationSchema, req.body);
  const observation = await updateTrendObservation(id, input);
  res.json({ data: observation });
});

export const removeObservation = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(trendObservationIdParamSchema, req.params);
  await deleteTrendObservation(id);
  res.status(204).send();
});

export const getHistory = asyncHandler(async (req: Request, res: Response) => {
  const { id: trendId } = parseInput(trendObservationIdParamSchema, req.params);
  const history = await getTrendHistory(trendId);
  res.json({ data: history });
});
