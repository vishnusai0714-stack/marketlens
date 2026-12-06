import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { getDashboardStats } from './stats.service.js';

export const statsRouter = Router();

statsRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const stats = await getDashboardStats();
    res.json({ data: stats });
  }),
);
