import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  competitorIdParamSchema,
  competitorListQuerySchema,
  createCompetitorSchema,
  extractFromUrlSchema,
  updateCompetitorSchema,
} from './competitor.schemas.js';
import { extractFromUrl } from './extraction.service.js';
import {
  createCompetitor,
  deleteCompetitor,
  getCompetitor,
  listCompetitors,
  updateCompetitor,
} from './competitor.service.js';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(competitorListQuerySchema, req.query);
  const result = await listCompetitors(query);
  res.json(result);
});

export const getById = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(competitorIdParamSchema, req.params);
  const competitor = await getCompetitor(id);
  res.json({ data: competitor });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createCompetitorSchema, req.body);
  const competitor = await createCompetitor(input);
  res.status(201).json({ data: competitor });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(competitorIdParamSchema, req.params);
  const input = parseInput(updateCompetitorSchema, req.body);
  const competitor = await updateCompetitor(id, input);
  res.json({ data: competitor });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(competitorIdParamSchema, req.params);
  await deleteCompetitor(id);
  res.status(204).send();
});

export const extract = asyncHandler(async (req: Request, res: Response) => {
  const { url } = parseInput(extractFromUrlSchema, req.body);
  const extracted = await extractFromUrl(url);
  res.json({ data: extracted });
});
