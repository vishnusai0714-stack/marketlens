import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import {
  getDashboardStats,
  getTrendDistribution,
  getOpportunityScoreDistribution,
  getRecentActivity,
  getTopOpportunities,
  getRecentlyUpdatedTrends,
} from './market-intelligence.service.js';

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getDashboardStats();
  res.json({ data });
});

export const getTrendsAnalytics = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getTrendDistribution();
  res.json({ data });
});

export const getOpportunityAnalytics = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getOpportunityScoreDistribution();
  res.json({ data });
});

export const getActivity = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getRecentActivity();
  res.json({ data });
});

export const getTop = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getTopOpportunities();
  res.json({ data });
});

export const getRecentTrends = asyncHandler(async (_req: Request, res: Response) => {
  const data = await getRecentlyUpdatedTrends();
  res.json({ data });
});
