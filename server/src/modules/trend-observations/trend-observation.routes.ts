import { Router } from 'express';
import {
  createObservation,
  getHistory,
  getObservation,
  listObservations,
  removeObservation,
  updateObservation,
} from './trend-observation.controller.js';

const trendObservationRouter = Router();

trendObservationRouter.get('/', listObservations);
trendObservationRouter.post('/', createObservation);
trendObservationRouter.get('/:id', getObservation);
trendObservationRouter.patch('/:id', updateObservation);
trendObservationRouter.delete('/:id', removeObservation);
trendObservationRouter.get('/trend/:id/history', getHistory);

export { trendObservationRouter };
