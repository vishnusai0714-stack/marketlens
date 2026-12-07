import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  createOpportunitySchema,
  opportunityIdParamSchema,
  opportunityListQuerySchema,
  updateOpportunitySchema,
} from './opportunity.schemas.js';
import {
  createOpportunity as svcCreateOpportunity,
  deleteOpportunity as svcDeleteOpportunity,
  getOpportunity as svcGetOpportunity,
  listOpportunities as svcListOpportunities,
  updateOpportunity as svcUpdateOpportunity,
  getOpportunityStats,
} from './opportunity.service.js';

export const listOpportunities = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(opportunityListQuerySchema, req.query);
  const result = await svcListOpportunities(query);
  res.json(result);
});

export const getOpportunity = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(opportunityIdParamSchema, req.params);
  const opportunity = await svcGetOpportunity(id);
  res.json({ data: opportunity });
});

export const createOpportunity = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createOpportunitySchema, req.body);
  const opportunity = await svcCreateOpportunity(input);
  res.status(201).json({ data: opportunity });
});

export const updateOpportunity = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(opportunityIdParamSchema, req.params);
  const input = parseInput(updateOpportunitySchema, req.body);
  const opportunity = await svcUpdateOpportunity(id, input);
  res.json({ data: opportunity });
});

export const removeOpportunity = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(opportunityIdParamSchema, req.params);
  await svcDeleteOpportunity(id);
  res.status(204).send();
});

export const getOpportunitiesStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await getOpportunityStats();
  res.json({ data: stats });
});
