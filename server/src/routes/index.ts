import { Router } from 'express';
import { comparisonRouter } from '../modules/comparison/comparison.routes.js';
import { healthRouter } from '../modules/health/health.routes.js';
import { competitorRouter } from '../modules/competitors/competitor.routes.js';
import { metaRouter } from '../modules/meta/meta.routes.js';
import { statsRouter } from '../modules/stats/stats.routes.js';

export const apiRouter = Router();

apiRouter.get('/', (_req, res) => {
  res.json({
    name: 'MarketLens API',
    version: '0.1.0',
    endpoints: {
      health: '/api/health',
      competitors: '/api/competitors',
      comparison: '/api/comparison',
      meta: '/api/meta',
      stats: '/api/stats',
    },
  });
});

apiRouter.use('/health', healthRouter);
apiRouter.use('/competitors', competitorRouter);
apiRouter.use('/comparison', comparisonRouter);
apiRouter.use('/meta', metaRouter);
apiRouter.use('/stats', statsRouter);
