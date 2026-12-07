import { Router } from 'express';
import {
  getActivity,
  getOpportunityAnalytics,
  getRecentTrends,
  getStats,
  getTop,
  getTrendsAnalytics,
} from './market-intelligence.controller.js';

const marketIntelligenceRouter = Router();

marketIntelligenceRouter.get('/stats', getStats);
marketIntelligenceRouter.get('/trends', getTrendsAnalytics);
marketIntelligenceRouter.get('/opportunities', getOpportunityAnalytics);
marketIntelligenceRouter.get('/activity', getActivity);
marketIntelligenceRouter.get('/top-opportunities', getTop);
marketIntelligenceRouter.get('/recent-trends', getRecentTrends);

export { marketIntelligenceRouter };
