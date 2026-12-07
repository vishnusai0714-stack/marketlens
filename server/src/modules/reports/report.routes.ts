import { Router } from 'express';
import { download, generate, list, remove } from './report.controller.js';

const reportRouter = Router();

reportRouter.get('/', list);
reportRouter.post('/', generate);
reportRouter.get('/:id/download', download);
reportRouter.delete('/:id', remove);

export { reportRouter };
