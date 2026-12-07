import { Router } from 'express';
import multer from 'multer';
import {
  createEvidence,
  createNote,
  deleteAttachmentHandler,
  downloadAttachment,
  getNote,
  getStats,
  listActivity,
  listAttachment,
  listEvidence,
  listNotes,
  removeEvidence,
  removeNote,
  updateEvidence,
  updateNote,
  uploadAttachment,
} from './research.controller.js';

const researchRouter = Router();

// Research notes
researchRouter.get('/notes', listNotes);
researchRouter.post('/notes', createNote);
researchRouter.get('/notes/:id', getNote);
researchRouter.patch('/notes/:id', updateNote);
researchRouter.delete('/notes/:id', removeNote);

// Research evidence
researchRouter.get('/evidence', listEvidence);
researchRouter.post('/evidence', createEvidence);
researchRouter.patch('/evidence/:id', updateEvidence);
researchRouter.delete('/evidence/:id', removeEvidence);

// Research activity
researchRouter.get('/activity', listActivity);

// Research stats
researchRouter.get('/stats', getStats);

// Research attachments
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

researchRouter.get('/notes/:id/attachments', listAttachment);
researchRouter.post('/attachments', upload.single('file'), uploadAttachment);
researchRouter.get('/attachments/:id/download', downloadAttachment);
researchRouter.delete('/attachments/:id', deleteAttachmentHandler);

export { researchRouter };