import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import type {
  CreateTrendObservationInput,
  TrendObservationListQuery,
  UpdateTrendObservationInput,
} from './trend-observation.schemas.js';

export interface TrendObservationDto {
  id: string;
  trendId: string;
  observedAt: string;
  status: string;
  confidence: string;
  notes: string | null;
  evidenceUrl: string | null;
  evidenceTitle: string | null;
  createdAt: string;
}

export interface TrendHistoryPoint {
  observedAt: string;
  status: string;
  confidence: string;
}

const observationInclude = {} satisfies Prisma.TrendObservationInclude;

function serializeObservation(
  record: Prisma.TrendObservationGetPayload<{ include: typeof observationInclude }>,
): TrendObservationDto {
  return {
    id: record.id,
    trendId: record.trendId,
    observedAt: record.observedAt.toISOString(),
    status: record.status,
    confidence: record.confidence,
    notes: record.notes,
    evidenceUrl: record.evidenceUrl,
    evidenceTitle: record.evidenceTitle,
    createdAt: record.observedAt.toISOString(),
  };
}

export async function listTrendObservations(query: TrendObservationListQuery) {
  const where: Prisma.TrendObservationWhereInput = {};

  if (query.trendId) where.trendId = query.trendId;
  if (query.status) where.status = query.status;
  if (query.confidence) where.confidence = query.confidence;

  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.trendObservation.count({ where }),
    prisma.trendObservation.findMany({
      where,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map(serializeObservation),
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

export async function getTrendObservation(id: string): Promise<TrendObservationDto> {
  const record = await prisma.trendObservation.findUnique({
    where: { id },
    include: observationInclude,
  });

  if (!record) throw AppError.notFound('Trend observation not found');
  return serializeObservation(record);
}

export async function createTrendObservation(
  input: CreateTrendObservationInput,
): Promise<TrendObservationDto> {
  const trend = await prisma.marketTrend.findUnique({
    where: { id: input.trendId },
    select: { id: true, status: true, title: true },
  });
  if (!trend) throw AppError.notFound('Market trend not found');

  const record = await prisma.$transaction(async (tx) => {
    const observation = await tx.trendObservation.create({
      data: {
        trendId: input.trendId,
        observedAt: input.observedAt,
        status: input.status,
        confidence: input.confidence,
        notes: input.notes ?? null,
        evidenceUrl: input.evidenceUrl ?? null,
        evidenceTitle: input.evidenceTitle ?? null,
      },
      include: observationInclude,
    });

    await tx.marketTrend.update({
      where: { id: input.trendId },
      data: {
        status: input.status,
        lastUpdated: input.observedAt,
      },
    });

    return observation;
  });

  return serializeObservation(record);
}

export async function updateTrendObservation(
  id: string,
  input: UpdateTrendObservationInput,
): Promise<TrendObservationDto> {
  const exists = await prisma.trendObservation.findUnique({
    where: { id },
    select: { id: true, trendId: true },
  });
  if (!exists) throw AppError.notFound('Trend observation not found');

  const record = await prisma.$transaction(async (tx) => {
    const observation = await tx.trendObservation.update({
      where: { id },
      data: {
        ...(input.observedAt !== undefined && { observedAt: input.observedAt }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.confidence !== undefined && { confidence: input.confidence }),
        ...(input.notes !== undefined && { notes: input.notes }),
        ...(input.evidenceUrl !== undefined && { evidenceUrl: input.evidenceUrl }),
        ...(input.evidenceTitle !== undefined && { evidenceTitle: input.evidenceTitle }),
      },
      include: observationInclude,
    });

    if (input.status !== undefined || input.observedAt !== undefined) {
      const latest = await tx.trendObservation.findFirst({
        where: { trendId: exists.trendId },
        orderBy: { observedAt: 'desc' },
        select: { status: true, observedAt: true },
      });
      if (latest) {
        await tx.marketTrend.update({
          where: { id: exists.trendId },
          data: {
            status: latest.status,
            lastUpdated: latest.observedAt,
          },
        });
      }
    }

    return observation;
  });

  return serializeObservation(record);
}

export async function deleteTrendObservation(id: string): Promise<void> {
  const observation = await prisma.trendObservation.findUnique({
    where: { id },
    select: { id: true, trendId: true },
  });
  if (!observation) throw AppError.notFound('Trend observation not found');

  await prisma.trendObservation.delete({ where: { id } });
}

export async function getTrendHistory(trendId: string): Promise<TrendHistoryPoint[]> {
  const trend = await prisma.marketTrend.findUnique({
    where: { id: trendId },
    select: { id: true },
  });
  if (!trend) throw AppError.notFound('Market trend not found');

  const records = await prisma.trendObservation.findMany({
    where: { trendId },
    orderBy: { observedAt: 'asc' },
    select: { observedAt: true, status: true, confidence: true },
  });

  return records.map((r) => ({
    observedAt: r.observedAt.toISOString(),
    status: r.status,
    confidence: r.confidence,
  }));
}
