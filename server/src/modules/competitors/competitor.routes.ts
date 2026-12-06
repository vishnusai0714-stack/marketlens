import { Router } from 'express';
import { create, getById, list, remove, update } from './competitor.controller.js';

export const competitorRouter = Router();

competitorRouter.get('/', list);
competitorRouter.post('/', create);
competitorRouter.get('/:id', getById);
competitorRouter.patch('/:id', update);
competitorRouter.delete('/:id', remove);
