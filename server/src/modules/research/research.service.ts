import { createReadStream, existsSync, promises as fs } from 'fs';
import { basename, extname, join } from 'path';
import { randomBytes } from 'crypto';
import { Prisma, ActivityType } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import type {
  CreateResearchEvidenceInput,
  CreateResearchNoteInput,
  ResearchActivityListQuery,
  ResearchEvidenceListQuery,
  ResearchNoteListQuery,
  UpdateResearchEvidenceInput,
  UpdateResearchNoteInput,
} from './research.schemas.js';

export interface ResearchNoteDto {
  id: string;
  title: string;
  description: string;
  category: string;
  confidence: string;
  verification: string;
  origin: string;
  tags: string[];
  competitorId: string;
  competitor: { id: string; name: string };
  createdAt: string;
  updatedAt: string;
}

export interface ResearchEvidenceDto {
  id: string;
  sourceUrl: string;
  sourceTitle: string;
  sourceExcerpt: string | null;
  competitorId: string;
  noteId: string | null;
  collectedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface ResearchAttachmentDto {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  noteId: string;
  createdAt: string;
}

export interface ResearchActivityDto {
  id: string;
  type: string;
  description: string;
  noteId: string | null;
  evidenceId: string | null;
  attachmentId: string | null;
  competitorId: string;
  metadata: unknown | null;
  createdAt: string;
}

const noteInclude = {
  competitor: { select: { id: true, name: true } },
  evidence: {
    select: {
      id: true,
      sourceUrl: true,
      sourceTitle: true,
      sourceExcerpt: true,
      collectedAt: true,
      createdAt: true,
    },
    orderBy: { collectedAt: 'desc' },
  },
  attachments: {
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      size: true,
      createdAt: true,
    },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.ResearchNoteInclude;

function serializeNote(record: Prisma.ResearchNoteGetPayload<{ include: typeof noteInclude }>): ResearchNoteDto {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    category: record.category,
    confidence: record.confidence,
    verification: record.verification,
    origin: record.origin,
    tags: record.tags,
    competitorId: record.competitorId,
    competitor: record.competitor,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function buildNoteWhere(query: ResearchNoteListQuery): Prisma.ResearchNoteWhereInput {
  const filters: Prisma.ResearchNoteWhereInput[] = [];

  if (query.search) {
    const term = query.search;
    filters.push({
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { tags: { has: term } },
      ],
    });
  }

  if (query.category) filters.push({ category: query.category });
  if (query.confidence) filters.push({ confidence: query.confidence });
  if (query.verification) filters.push({ verification: query.verification });
  if (query.origin) filters.push({ origin: query.origin });
  if (query.competitorId) filters.push({ competitorId: query.competitorId });
  if (query.tag) filters.push({ tags: { has: query.tag } });

  return filters.length ? { AND: filters } : {};
}

export async function listResearchNotes(query: ResearchNoteListQuery) {
  const where = buildNoteWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.researchNote.count({ where }),
    prisma.researchNote.findMany({
      where,
      include: noteInclude,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map(serializeNote),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
}

export async function getResearchNote(id: string): Promise<ResearchNoteDto> {
  const record = await prisma.researchNote.findUnique({
    where: { id },
    include: noteInclude,
  });

  if (!record) throw AppError.notFound('Research note not found');
  return serializeNote(record);
}

export async function createResearchNote(input: CreateResearchNoteInput): Promise<ResearchNoteDto> {
  const competitorExists = await prisma.competitor.findUnique({
    where: { id: input.competitorId },
    select: { id: true },
  });
  if (!competitorExists) throw AppError.notFound('Competitor not found');

  const record = await prisma.researchNote.create({
    data: {
      title: input.title,
      description: input.description,
      category: input.category,
      confidence: input.confidence,
      verification: input.verification,
      origin: input.origin,
      tags: input.tags,
      competitorId: input.competitorId,
    },
    include: noteInclude,
  });

  await createActivity({
    type: 'NOTE_CREATED',
    description: `Created research note "${input.title}"`,
    noteId: record.id,
    competitorId: input.competitorId,
  });

  return serializeNote(record);
}

export async function updateResearchNote(id: string, input: UpdateResearchNoteInput): Promise<ResearchNoteDto> {
  const exists = await prisma.researchNote.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Research note not found');

  const record = await prisma.researchNote.update({
    where: { id },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.confidence !== undefined && { confidence: input.confidence }),
      ...(input.verification !== undefined && { verification: input.verification }),
      ...(input.origin !== undefined && { origin: input.origin }),
      ...(input.tags !== undefined && { tags: input.tags }),
    },
    include: noteInclude,
  });

  await createActivity({
    type: 'NOTE_UPDATED',
    description: `Updated research note "${record.title}"`,
    noteId: record.id,
    competitorId: record.competitorId,
  });

  return serializeNote(record);
}

export async function deleteResearchNote(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const note = await tx.researchNote.findUnique({ where: { id } });
    if (!note) throw AppError.notFound('Research note not found');

    await tx.researchNote.delete({ where: { id } });

    await createActivityInTx(tx, {
      type: 'NOTE_DELETED',
      description: `Deleted research note "${note.title}"`,
      competitorId: note.competitorId,
    });
  });
}

export async function createResearchEvidence(input: CreateResearchEvidenceInput): Promise<ResearchEvidenceDto> {
  const competitorExists = await prisma.competitor.findUnique({
    where: { id: input.competitorId },
    select: { id: true },
  });
  if (!competitorExists) throw AppError.notFound('Competitor not found');

  if (input.noteId) {
    const noteExists = await prisma.researchNote.findUnique({
      where: { id: input.noteId },
      select: { id: true },
    });
    if (!noteExists) throw AppError.notFound('Research note not found');
  }

  const record = await prisma.researchEvidence.create({
    data: {
      sourceUrl: input.sourceUrl,
      sourceTitle: input.sourceTitle,
      sourceExcerpt: input.sourceExcerpt ?? null,
      competitorId: input.competitorId,
      noteId: input.noteId ?? null,
    },
  });

  await createActivity({
    type: 'EVIDENCE_ADDED',
    description: `Added evidence "${input.sourceTitle}"`,
    evidenceId: record.id,
    competitorId: input.competitorId,
  });

  return {
    id: record.id,
    sourceUrl: record.sourceUrl,
    sourceTitle: record.sourceTitle,
    sourceExcerpt: record.sourceExcerpt,
    competitorId: record.competitorId,
    noteId: record.noteId,
    collectedAt: record.collectedAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function updateResearchEvidence(
  id: string,
  input: UpdateResearchEvidenceInput,
): Promise<ResearchEvidenceDto> {
  const exists = await prisma.researchEvidence.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Research evidence not found');

  const record = await prisma.researchEvidence.update({
    where: { id },
    data: {
      ...(input.sourceUrl !== undefined && { sourceUrl: input.sourceUrl }),
      ...(input.sourceTitle !== undefined && { sourceTitle: input.sourceTitle }),
      ...(input.sourceExcerpt !== undefined && { sourceExcerpt: input.sourceExcerpt }),
      ...(input.noteId !== undefined && { noteId: input.noteId }),
    },
  });

  await createActivity({
    type: 'EVIDENCE_UPDATED',
    description: `Updated evidence "${record.sourceTitle}"`,
    evidenceId: record.id,
    competitorId: record.competitorId,
  });

  return {
    id: record.id,
    sourceUrl: record.sourceUrl,
    sourceTitle: record.sourceTitle,
    sourceExcerpt: record.sourceExcerpt,
    competitorId: record.competitorId,
    noteId: record.noteId,
    collectedAt: record.collectedAt.toISOString(),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function deleteResearchEvidence(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const evidence = await tx.researchEvidence.findUnique({ where: { id } });
    if (!evidence) throw AppError.notFound('Research evidence not found');

    await tx.researchEvidence.delete({ where: { id } });

    await createActivityInTx(tx, {
      type: 'EVIDENCE_REMOVED',
      description: `Removed evidence "${evidence.sourceTitle}"`,
      competitorId: evidence.competitorId,
    });
  });
}

export async function listResearchEvidence(query: ResearchEvidenceListQuery) {
  const where: Prisma.ResearchEvidenceWhereInput = {};

  if (query.competitorId) where.competitorId = query.competitorId;
  if (query.noteId) where.noteId = query.noteId;

  if (query.search) {
    const term = query.search;
    where.OR = [
      { sourceTitle: { contains: term, mode: 'insensitive' } },
      { sourceUrl: { contains: term, mode: 'insensitive' } },
    ];
  }

  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.researchEvidence.count({ where }),
    prisma.researchEvidence.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map((r) => ({
      id: r.id,
      sourceUrl: r.sourceUrl,
      sourceTitle: r.sourceTitle,
      sourceExcerpt: r.sourceExcerpt,
      competitorId: r.competitorId,
      noteId: r.noteId,
      collectedAt: r.collectedAt.toISOString(),
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
    })),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
}

const UPLOAD_DIR = join(process.cwd(), 'uploads');

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
  'text/csv',
  'image/png',
  'image/jpeg',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt', '.csv', '.png', '.jpg', '.jpeg']);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function safeFilename(originalName: string): string {
  const ext = extname(originalName);
  const base = basename(originalName, ext).replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${randomBytes(16).toString('hex')}_${base}${ext.toLowerCase()}`;
}

function validateFile(file: Express.Multer.File): void {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    throw AppError.badRequest(
      `Unsupported file type: ${file.mimetype}. Allowed: PDF, DOCX, TXT, CSV, PNG, JPG.`,
    );
  }
  const ext = extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw AppError.badRequest(
      `Unsupported file extension: ${ext || 'none'}. Allowed: .pdf, .docx, .txt, .csv, .png, .jpg, .jpeg.`,
    );
  }
  if (file.size > MAX_FILE_SIZE) {
    throw AppError.badRequest(
      `File too large: ${file.size} bytes. Maximum: 10 MB.`,
    );
  }
}

async function ensureUploadDir(): Promise<void> {
  if (!existsSync(UPLOAD_DIR)) {
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
  }
}

export async function createAttachment(
  noteId: string,
  file: Express.Multer.File,
): Promise<ResearchAttachmentDto> {
  validateFile(file);
  await ensureUploadDir();

  const note = await prisma.researchNote.findUnique({
    where: { id: noteId },
    select: { id: true, competitorId: true },
  });
  if (!note) throw AppError.notFound('Research note not found');

  const filename = safeFilename(file.originalname);
  const filepath = join(UPLOAD_DIR, filename);

  await fs.writeFile(filepath, file.buffer);

  const record = await prisma.researchAttachment.create({
    data: {
      filename,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      noteId,
    },
  });

  await createActivity({
    type: 'ATTACHMENT_ADDED',
    description: `Uploaded attachment "${file.originalname}"`,
    noteId,
    attachmentId: record.id,
    competitorId: note.competitorId,
  });

  return {
    id: record.id,
    filename: record.filename,
    originalName: record.originalName,
    mimeType: record.mimeType,
    size: record.size,
    noteId: record.noteId,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listAttachments(noteId: string): Promise<ResearchAttachmentDto[]> {
  const records = await prisma.researchAttachment.findMany({
    where: { noteId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      size: true,
      noteId: true,
      createdAt: true,
    },
  });

  return records.map((r) => ({
    id: r.id,
    filename: r.filename,
    originalName: r.originalName,
    mimeType: r.mimeType,
    size: r.size,
    noteId: r.noteId,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getAttachment(id: string): Promise<ResearchAttachmentDto & { filepath: string }> {
  const record = await prisma.researchAttachment.findUnique({
    where: { id },
    select: {
      id: true,
      filename: true,
      originalName: true,
      mimeType: true,
      size: true,
      noteId: true,
      createdAt: true,
    },
  });

  if (!record) throw AppError.notFound('Attachment not found');

  const filepath = join(UPLOAD_DIR, record.filename);
  if (!existsSync(filepath)) {
    throw AppError.notFound('Attachment file not found on disk');
  }

  return {
    ...record,
    filepath,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function deleteAttachment(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const attachment = await tx.researchAttachment.findUnique({
      where: { id },
      select: { id: true, filename: true, noteId: true },
    });
    if (!attachment) throw AppError.notFound('Attachment not found');

    const note = await tx.researchNote.findUnique({
      where: { id: attachment.noteId },
      select: { competitorId: true },
    });

    await createActivityInTx(tx, {
      type: 'ATTACHMENT_REMOVED',
      description: `Deleted attachment "${attachment.filename}"`,
      attachmentId: attachment.id,
      competitorId: note?.competitorId ?? '',
    });

    await tx.researchAttachment.delete({ where: { id } });

    const filepath = join(UPLOAD_DIR, attachment.filename);
    if (existsSync(filepath)) {
      await fs.unlink(filepath);
    }
  });
}

export async function listResearchActivity(query: ResearchActivityListQuery) {
  const where: Prisma.ResearchActivityWhereInput = {};

  if (query.competitorId) where.competitorId = query.competitorId;
  if (query.noteId) where.noteId = query.noteId;
  if (query.type) where.type = query.type;

  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.researchActivity.count({ where }),
    prisma.researchActivity.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map((r) => ({
      id: r.id,
      type: r.type,
      description: r.description,
      noteId: r.noteId,
      evidenceId: r.evidenceId,
      attachmentId: r.attachmentId,
      competitorId: r.competitorId,
      metadata: r.metadata,
      createdAt: r.createdAt.toISOString(),
    })),
    meta: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
}

export async function getResearchStats() {
  const [totalNotes, totalEvidence, verifiedFindings, unverifiedFindings] = await Promise.all([
    prisma.researchNote.count(),
    prisma.researchEvidence.count(),
    prisma.researchNote.count({ where: { verification: 'VERIFIED' } }),
    prisma.researchNote.count({ where: { verification: 'UNVERIFIED' } }),
  ]);

  const recentActivity = await prisma.researchActivity.findMany({
    orderBy: { createdAt: 'desc' },
    take: 10,
    select: {
      id: true,
      type: true,
      description: true,
      createdAt: true,
    },
  });

  return {
    totalNotes,
    totalEvidence,
    verifiedFindings,
    unverifiedFindings,
    recentActivity: recentActivity.map((a) => ({
      id: a.id,
      type: a.type,
      description: a.description,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

async function createActivity(data: {
  type: ActivityType;
  description: string;
  noteId?: string | null;
  evidenceId?: string | null;
  attachmentId?: string | null;
  competitorId: string;
}) {
  await prisma.researchActivity.create({
    data: {
      type: data.type,
      description: data.description,
      noteId: data.noteId ?? null,
      evidenceId: data.evidenceId ?? null,
      attachmentId: data.attachmentId ?? null,
      competitorId: data.competitorId,
    },
  });
}

async function createActivityInTx(tx: Prisma.TransactionClient, data: {
  type: ActivityType;
  description: string;
  noteId?: string | null;
  evidenceId?: string | null;
  attachmentId?: string | null;
  competitorId: string;
}) {
  await tx.researchActivity.create({
    data: {
      type: data.type,
      description: data.description,
      noteId: data.noteId ?? null,
      evidenceId: data.evidenceId ?? null,
      attachmentId: data.attachmentId ?? null,
      competitorId: data.competitorId,
    },
  });
}