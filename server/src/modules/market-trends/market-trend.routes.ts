import { Router } from 'express';
import {
  createTrend,
  getTrend,
  getTrendsStats,
  listTrends,
  removeTrend,
  updateTrend,
} from './market-trend.controller.js';

const marketTrendRouter = Router();

marketTrendRouter.get('/', listTrends);
marketTrendRouter.post('/', createTrend);
marketTrendRouter.get('/stats', getTrendsStats);
marketTrendRouter.get('/:id', getTrend);
marketTrendRouter.patch('/:id', updateTrend);
marketTrendRouter.delete('/:id', removeTrend);

export { marketTrendRouter };
