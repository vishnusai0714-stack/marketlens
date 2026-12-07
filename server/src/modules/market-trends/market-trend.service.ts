import { Prisma, TrendStatus } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import type {
  CreateMarketTrendInput,
  MarketTrendListQuery,
  UpdateMarketTrendInput,
} from './market-trend.schemas.js';

export interface MarketTrendDto {
  id: string;
  title: string;
  description: string;
  industryId: string;
  industry: { id: string; name: string };
  category: string;
  status: string;
  origin: string;
  confidence: string;
  verification: string;
  sourceUrl: string | null;
  sourceTitle: string | null;
  firstObserved: string;
  lastUpdated: string;
  competitors: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

const trendInclude = {
  industry: { select: { id: true, name: true } },
  competitors: {
    select: {
      competitor: { select: { id: true, name: true } },
    },
    orderBy: { competitor: { name: 'asc' } },
  },
} satisfies Prisma.MarketTrendInclude;

function serializeTrend(
  record: Prisma.MarketTrendGetPayload<{ include: typeof trendInclude }>,
): MarketTrendDto {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    industryId: record.industryId,
    industry: record.industry,
    category: record.category,
    status: record.status,
    origin: record.origin,
    confidence: record.confidence,
    verification: record.verification,
    sourceUrl: record.sourceUrl,
    sourceTitle: record.sourceTitle,
    firstObserved: record.firstObserved.toISOString(),
    lastUpdated: record.lastUpdated.toISOString(),
    competitors: record.competitors.map((tc) => tc.competitor),
    createdAt: record.firstObserved.toISOString(),
    updatedAt: record.lastUpdated.toISOString(),
  };
}

function buildTrendWhere(query: MarketTrendListQuery): Prisma.MarketTrendWhereInput {
  const filters: Prisma.MarketTrendWhereInput[] = [];

  if (query.search) {
    const term = query.search;
    filters.push({
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { category: { contains: term, mode: 'insensitive' } },
      ],
    });
  }

  if (query.industryId) filters.push({ industryId: query.industryId });
  if (query.category) filters.push({ category: query.category });
  if (query.status) filters.push({ status: query.status });
  if (query.origin) filters.push({ origin: query.origin });
  if (query.confidence) filters.push({ confidence: query.confidence });
  if (query.verification) filters.push({ verification: query.verification });
  if (query.competitorId) {
    filters.push({
      competitors: { some: { competitorId: query.competitorId } },
    });
  }

  return filters.length ? { AND: filters } : {};
}

export async function listMarketTrends(query: MarketTrendListQuery) {
  const where = buildTrendWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.marketTrend.count({ where }),
    prisma.marketTrend.findMany({
      where,
      include: trendInclude,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map(serializeTrend),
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

export async function getMarketTrend(id: string): Promise<MarketTrendDto> {
  const record = await prisma.marketTrend.findUnique({
    where: { id },
    include: trendInclude,
  });

  if (!record) throw AppError.notFound('Market trend not found');
  return serializeTrend(record);
}

export async function createMarketTrend(
  input: CreateMarketTrendInput,
): Promise<MarketTrendDto> {
  const industryExists = await prisma.industry.findUnique({
    where: { id: input.industryId },
    select: { id: true },
  });
  if (!industryExists) throw AppError.notFound('Industry not found');

  if (input.competitorIds.length > 0) {
    const competitorCount = await prisma.competitor.count({
      where: { id: { in: input.competitorIds } },
    });
    if (competitorCount !== input.competitorIds.length) {
      throw AppError.notFound('One or more competitors not found');
    }
  }

  const record = await prisma.marketTrend.create({
    data: {
      title: input.title,
      description: input.description,
      industryId: input.industryId,
      category: input.category,
      status: input.status,
      origin: input.origin,
      confidence: input.confidence,
      verification: input.verification,
      sourceUrl: input.sourceUrl ?? null,
      sourceTitle: input.sourceTitle ?? null,
      competitors: {
        create: input.competitorIds.map((competitorId) => ({
          competitorId,
        })),
      },
    },
    include: trendInclude,
  });

  return serializeTrend(record);
}

export async function updateMarketTrend(
  id: string,
  input: UpdateMarketTrendInput,
): Promise<MarketTrendDto> {
  const exists = await prisma.marketTrend.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Market trend not found');

  if (input.industryId) {
    const industryExists = await prisma.industry.findUnique({
      where: { id: input.industryId },
      select: { id: true },
    });
    if (!industryExists) throw AppError.notFound('Industry not found');
  }

  const record = await prisma.marketTrend.update({
    where: { id },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.industryId !== undefined && { industryId: input.industryId }),
      ...(input.category !== undefined && { category: input.category }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.origin !== undefined && { origin: input.origin }),
      ...(input.confidence !== undefined && { confidence: input.confidence }),
      ...(input.verification !== undefined && { verification: input.verification }),
      ...(input.sourceUrl !== undefined && { sourceUrl: input.sourceUrl }),
      ...(input.sourceTitle !== undefined && { sourceTitle: input.sourceTitle }),
      ...(input.competitorIds !== undefined && {
        competitors: {
          deleteMany: {},
          create: input.competitorIds.map((competitorId) => ({ competitorId })),
        },
      }),
    },
    include: trendInclude,
  });

  return serializeTrend(record);
}

export async function deleteMarketTrend(id: string): Promise<void> {
  const trend = await prisma.marketTrend.findUnique({
    where: { id },
    select: { id: true, title: true },
  });
  if (!trend) throw AppError.notFound('Market trend not found');

  await prisma.marketTrend.delete({ where: { id } });
}

export async function getTrendStats() {
  const [total, byStatus, byOrigin, recent] = await Promise.all([
    prisma.marketTrend.count(),
    prisma.marketTrend.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.marketTrend.groupBy({
      by: ['origin'],
      _count: { origin: true },
    }),
    prisma.marketTrend.findMany({
      orderBy: { lastUpdated: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        status: true,
        industry: { select: { name: true } },
        lastUpdated: true,
      },
    }),
  ]);

  return {
    total,
    byStatus: byStatus.map((item) => ({ status: item.status, count: item._count.status })),
    byOrigin: byOrigin.map((item) => ({ origin: item.origin, count: item._count.origin })),
    recent: recent.map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      industry: item.industry.name,
      updatedAt: item.lastUpdated.toISOString(),
    })),
  };
}
