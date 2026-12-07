import { Router } from 'express';
import { categoryIntelligenceRouter } from '../modules/category-intelligence/category-intelligence.routes.js';
import { comparisonRouter } from '../modules/comparison/comparison.routes.js';
import { healthRouter } from '../modules/health/health.routes.js';
import { competitorRouter } from '../modules/competitors/competitor.routes.js';
import { marketIntelligenceRouter } from '../modules/market-intelligence/market-intelligence.routes.js';
import { marketTrendRouter } from '../modules/market-trends/market-trend.routes.js';
import { metaRouter } from '../modules/meta/meta.routes.js';
import { opportunityRouter } from '../modules/opportunities/opportunity.routes.js';
import { reportRouter } from '../modules/reports/report.routes.js';
import { researchRouter } from '../modules/research/research.routes.js';
import { scoringRouter } from '../modules/opportunity-scoring/opportunity-scoring.routes.js';
import { statsRouter } from '../modules/stats/stats.routes.js';
import { trendObservationRouter } from '../modules/trend-observations/trend-observation.routes.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({
    name: 'MarketLens API',
    version: '0.1.0',
    endpoints: {
      health: '/api/health',
      competitors: '/api/competitors',
      comparison: '/api/comparison',
      marketTrends: '/api/market-trends',
      trendObservations: '/api/trend-observations',
      categoryIntelligence: '/api/category-intelligence',
      opportunities: '/api/opportunities',
      opportunityScoring: '/api/opportunities/scoring',
      marketIntelligence: '/api/market-intelligence',
      meta: '/api/meta',
      stats: '/api/stats',
      reports: '/api/reports',
    },
  });
});

apiRouter.use('/health', healthRouter);
apiRouter.use('/competitors', competitorRouter);
apiRouter.use('/comparison', comparisonRouter);
apiRouter.use('/market-trends', marketTrendRouter);
apiRouter.use('/trend-observations', trendObservationRouter);
apiRouter.use('/category-intelligence', categoryIntelligenceRouter);
apiRouter.use('/opportunities', opportunityRouter);
apiRouter.use('/opportunities/scoring', scoringRouter);
apiRouter.use('/market-intelligence', marketIntelligenceRouter);
apiRouter.use('/meta', metaRouter);
apiRouter.use('/stats', statsRouter);
apiRouter.use('/research', researchRouter);
apiRouter.use('/reports', reportRouter);
