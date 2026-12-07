import { Router } from 'express';
import {
  listCategoryResearchSummaries,
  listCompetitiveGaps,
  listCompetitorDistribution,
  listIndustrySummaries,
  listPopularServices,
  listPopularTechnologies,
} from './category-intelligence.controller.js';

const categoryIntelligenceRouter = Router();

categoryIntelligenceRouter.get('/industries', listIndustrySummaries);
categoryIntelligenceRouter.get('/distribution', listCompetitorDistribution);
categoryIntelligenceRouter.get('/services', listPopularServices);
categoryIntelligenceRouter.get('/technologies', listPopularTechnologies);
categoryIntelligenceRouter.get('/gaps', listCompetitiveGaps);
categoryIntelligenceRouter.get('/summaries', listCategoryResearchSummaries);

export { categoryIntelligenceRouter };
