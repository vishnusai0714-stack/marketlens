import { Router } from 'express';
import { create, extract, getById, list, remove, update } from './competitor.controller.js';

export const competitorRouter = Router();

competitorRouter.get('/', list);
competitorRouter.post('/', create);
competitorRouter.post('/extract', extract);
competitorRouter.get('/:id', getById);
competitorRouter.patch('/:id', update);
competitorRouter.delete('/:id', remove);
