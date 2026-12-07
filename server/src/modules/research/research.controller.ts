import { promises as fs } from 'fs';
import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import {
  createResearchEvidenceSchema,
  createResearchNoteSchema,
  researchAttachmentUploadSchema,
  researchEvidenceListQuerySchema,
  researchIdParamSchema,
  researchNoteListQuerySchema,
  researchActivityListQuerySchema,
  updateResearchEvidenceSchema,
  updateResearchNoteSchema,
} from './research.schemas.js';
import {
  createAttachment,
  createResearchEvidence,
  createResearchNote,
  deleteAttachment,
  deleteResearchEvidence,
  deleteResearchNote,
  getAttachment,
  getResearchNote,
  listAttachments,
  listResearchActivity,
  listResearchEvidence,
  listResearchNotes,
  getResearchStats,
  updateResearchEvidence,
  updateResearchNote,
} from './research.service.js';

export const listNotes = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(researchNoteListQuerySchema, req.query);
  const result = await listResearchNotes(query);
  res.json(result);
});

export const getNote = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  const note = await getResearchNote(id);
  res.json({ data: note });
});

export const createNote = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createResearchNoteSchema, req.body);
  const note = await createResearchNote(input);
  res.status(201).json({ data: note });
});

export const updateNote = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  const input = parseInput(updateResearchNoteSchema, req.body);
  const note = await updateResearchNote(id, input);
  res.json({ data: note });
});

export const removeNote = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  await deleteResearchNote(id);
  res.status(204).send();
});

export const listEvidence = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(researchEvidenceListQuerySchema, req.query);
  const result = await listResearchEvidence(query);
  res.json(result);
});

export const createEvidence = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createResearchEvidenceSchema, req.body);
  const evidence = await createResearchEvidence(input);
  res.status(201).json({ data: evidence });
});

export const updateEvidence = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  const input = parseInput(updateResearchEvidenceSchema, req.body);
  const evidence = await updateResearchEvidence(id, input);
  res.json({ data: evidence });
});

export const removeEvidence = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  await deleteResearchEvidence(id);
  res.status(204).send();
});

export const listActivity = asyncHandler(async (req: Request, res: Response) => {
  const query = parseInput(researchActivityListQuerySchema, req.query);
  const result = await listResearchActivity(query);
  res.json(result);
});

export const getStats = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await getResearchStats();
  res.json({ data: stats });
});

export const uploadAttachment = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) {
    throw new Error('No file uploaded');
  }

  const input = parseInput(researchAttachmentUploadSchema, {
    noteId: (req.body as unknown as { noteId?: string }).noteId,
  });

  const attachment = await createAttachment(input.noteId, req.file);
  res.status(201).json({ data: attachment });
});

export const listAttachment = asyncHandler(async (req: Request, res: Response) => {
  const { id: noteId } = parseInput(researchIdParamSchema, req.params);
  const attachments = await listAttachments(noteId);
  res.json({ data: attachments });
});

export const downloadAttachment = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  const attachment = await getAttachment(id);
  const file = await fs.readFile(attachment.filepath);
  res.status(200).type(attachment.mimeType).send(file);
});

export const deleteAttachmentHandler = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(researchIdParamSchema, req.params);
  await deleteAttachment(id);
  res.status(204).send();
});