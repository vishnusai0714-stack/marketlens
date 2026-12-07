import { Router } from 'express';
import {
  scoreOpportunity,
  getScore,
  getScoreHistory,
  updateScoreInputs,
} from './opportunity-scoring.controller.js';

const scoringRouter = Router();

scoringRouter.post('/:id/score', scoreOpportunity);
scoringRouter.patch('/:id/inputs', updateScoreInputs);
scoringRouter.get('/:id', getScore);
scoringRouter.get('/:id/history', getScoreHistory);

export { scoringRouter };
