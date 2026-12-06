import { Router } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { getMeta } from './meta.service.js';

export const metaRouter = Router();

metaRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const meta = await getMeta();
    res.json({ data: meta });
  }),
);
