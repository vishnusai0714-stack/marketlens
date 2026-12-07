import type { Request, Response } from 'express';
import { asyncHandler } from '../../lib/async-handler.js';
import { parseInput } from '../../lib/parse-input.js';
import { createReportSchema, reportIdParamSchema } from './report.schemas.js';
import { createReport, deleteReport, getReportFile, listReports } from './report.service.js';

export const list = asyncHandler(async (_req: Request, res: Response) => {
  const reports = await listReports();
  res.json({ data: reports });
});

export const generate = asyncHandler(async (req: Request, res: Response) => {
  const input = parseInput(createReportSchema, req.body);
  const report = await createReport(input);
  res.status(201).json({ data: report });
});

export const download = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(reportIdParamSchema, req.params);
  const file = await getReportFile(id);
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${file.filename}"`);
  res.send(file.content);
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  const { id } = parseInput(reportIdParamSchema, req.params);
  await deleteReport(id);
  res.status(204).send();
});
