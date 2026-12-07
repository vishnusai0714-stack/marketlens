import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import {
  getCompetitiveGaps as serviceCompetitiveGaps,
  getCompetitorDistribution as serviceCompetitorDistribution,
  getCategoryResearchSummaries as serviceCategoryResearchSummaries,
  getIndustrySummaries as serviceIndustrySummaries,
  getPopularServices as servicePopularServices,
  getPopularTechnologies as servicePopularTechnologies,
} from './category-intelligence.service.js';

export const listIndustrySummaries = asyncHandler(async (_req: Request, res: Response) => {
  const data = await serviceIndustrySummaries();
  res.json({ data });
});

export const listCompetitorDistribution = asyncHandler(async (_req: Request, res: Response) => {
  const data = await serviceCompetitorDistribution();
  res.json({ data });
});

export const listPopularServices = asyncHandler(async (_req: Request, res: Response) => {
  const data = await servicePopularServices();
  res.json({ data });
});

export const listPopularTechnologies = asyncHandler(async (_req: Request, res: Response) => {
  const data = await servicePopularTechnologies();
  res.json({ data });
});

export const listCompetitiveGaps = asyncHandler(async (_req: Request, res: Response) => {
  const data = await serviceCompetitiveGaps();
  res.json({ data });
});

export const listCategoryResearchSummaries = asyncHandler(async (_req: Request, res: Response) => {
  const data = await serviceCategoryResearchSummaries();
  res.json({ data });
});
