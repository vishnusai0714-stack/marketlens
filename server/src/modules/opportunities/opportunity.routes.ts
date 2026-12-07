import { Router } from 'express';
import {
  createOpportunity,
  getOpportunitiesStats,
  getOpportunity,
  listOpportunities,
  removeOpportunity,
  updateOpportunity,
} from './opportunity.controller.js';

const opportunityRouter = Router();

opportunityRouter.get('/', listOpportunities);
opportunityRouter.post('/', createOpportunity);
opportunityRouter.get('/stats', getOpportunitiesStats);
opportunityRouter.get('/:id', getOpportunity);
opportunityRouter.patch('/:id', updateOpportunity);
opportunityRouter.delete('/:id', removeOpportunity);

export { opportunityRouter };
