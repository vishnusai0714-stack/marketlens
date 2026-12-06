import { Router } from 'express';
import { compare } from './comparison.controller.js';

export const comparisonRouter = Router();

comparisonRouter.get('/', compare);
