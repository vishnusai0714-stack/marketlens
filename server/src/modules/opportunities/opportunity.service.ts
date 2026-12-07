import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import type {
  CreateOpportunityInput,
  OpportunityListQuery,
  UpdateOpportunityInput,
} from './opportunity.schemas.js';

export interface OpportunityDto {
  id: string;
  title: string;
  description: string;
  marketProblem: string;
  proposedOpportunity: string;
  industryId: string;
  industry: { id: string; name: string };
  status: string;
  confidence: string;
  score: number;
  scoreBreakdown: unknown | null;
  competitors: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

const opportunityInclude = {
  industry: { select: { id: true, name: true } },
  competitors: {
    select: {
      competitor: { select: { id: true, name: true } },
    },
    orderBy: { competitor: { name: 'asc' } },
  },
} satisfies Prisma.OpportunityInclude;

function serializeOpportunity(
  record: Prisma.OpportunityGetPayload<{ include: typeof opportunityInclude }>,
): OpportunityDto {
  return {
    id: record.id,
    title: record.title,
    description: record.description,
    marketProblem: record.marketProblem,
    proposedOpportunity: record.proposedOpportunity,
    industryId: record.industryId,
    industry: record.industry,
    status: record.status,
    confidence: record.confidence,
    score: record.score,
    scoreBreakdown: record.scoreBreakdown,
    competitors: record.competitors.map((oc) => oc.competitor),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function buildOpportunityWhere(query: OpportunityListQuery): Prisma.OpportunityWhereInput {
  const filters: Prisma.OpportunityWhereInput[] = [];

  if (query.search) {
    const term = query.search;
    filters.push({
      OR: [
        { title: { contains: term, mode: 'insensitive' } },
        { description: { contains: term, mode: 'insensitive' } },
        { marketProblem: { contains: term, mode: 'insensitive' } },
        { proposedOpportunity: { contains: term, mode: 'insensitive' } },
      ],
    });
  }

  if (query.industryId) filters.push({ industryId: query.industryId });
  if (query.status) filters.push({ status: query.status });
  if (query.confidence) filters.push({ confidence: query.confidence });
  if (query.competitorId) {
    filters.push({
      competitors: { some: { competitorId: query.competitorId } },
    });
  }

  return filters.length ? { AND: filters } : {};
}

export async function listOpportunities(query: OpportunityListQuery) {
  const where = buildOpportunityWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.opportunity.count({ where }),
    prisma.opportunity.findMany({
      where,
      include: opportunityInclude,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map(serializeOpportunity),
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

export async function getOpportunity(id: string): Promise<OpportunityDto> {
  const record = await prisma.opportunity.findUnique({
    where: { id },
    include: opportunityInclude,
  });

  if (!record) throw AppError.notFound('Opportunity not found');
  return serializeOpportunity(record);
}

export async function createOpportunity(
  input: CreateOpportunityInput,
): Promise<OpportunityDto> {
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

  const record = await prisma.opportunity.create({
    data: {
      title: input.title,
      description: input.description,
      marketProblem: input.marketProblem,
      proposedOpportunity: input.proposedOpportunity,
      industryId: input.industryId,
      status: input.status,
      confidence: input.confidence,
      score: 0,
      scoreBreakdown: Prisma.JsonNull,
      competitors: {
        create: input.competitorIds.map((competitorId) => ({
          competitorId,
        })),
      },
    },
    include: opportunityInclude,
  });

  return serializeOpportunity(record);
}

export async function updateOpportunity(
  id: string,
  input: UpdateOpportunityInput,
): Promise<OpportunityDto> {
  const exists = await prisma.opportunity.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Opportunity not found');

  if (input.industryId) {
    const industryExists = await prisma.industry.findUnique({
      where: { id: input.industryId },
      select: { id: true },
    });
    if (!industryExists) throw AppError.notFound('Industry not found');
  }

  const record = await prisma.opportunity.update({
    where: { id },
    data: {
      ...(input.title !== undefined && { title: input.title }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.marketProblem !== undefined && { marketProblem: input.marketProblem }),
      ...(input.proposedOpportunity !== undefined && {
        proposedOpportunity: input.proposedOpportunity,
      }),
      ...(input.industryId !== undefined && { industryId: input.industryId }),
      ...(input.status !== undefined && { status: input.status }),
      ...(input.confidence !== undefined && { confidence: input.confidence }),
      ...(input.competitorIds !== undefined && {
        competitors: {
          deleteMany: {},
          create: input.competitorIds.map((competitorId) => ({ competitorId })),
        },
      }),
    },
    include: opportunityInclude,
  });

  return serializeOpportunity(record);
}

export async function deleteOpportunity(id: string): Promise<void> {
  const opportunity = await prisma.opportunity.findUnique({
    where: { id },
    select: { id: true, title: true },
  });
  if (!opportunity) throw AppError.notFound('Opportunity not found');

  await prisma.opportunity.delete({ where: { id } });
}

export async function getOpportunityStats() {
  const [total, byStatus, byConfidence, highPotential, recent] = await Promise.all([
    prisma.opportunity.count(),
    prisma.opportunity.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.opportunity.groupBy({
      by: ['confidence'],
      _count: { confidence: true },
    }),
    prisma.opportunity.count({ where: { score: { gte: 70 } } }),
    prisma.opportunity.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        status: true,
        score: true,
        industry: { select: { name: true } },
        updatedAt: true,
      },
    }),
  ]);

  return {
    total,
    byStatus: byStatus.map((item) => ({ status: item.status, count: item._count.status })),
    byConfidence: byConfidence.map((item) => ({
      confidence: item.confidence,
      count: item._count.confidence,
    })),
    highPotential,
    recent: recent.map((item) => ({
      id: item.id,
      title: item.title,
      status: item.status,
      score: item.score,
      industry: item.industry.name,
      updatedAt: item.updatedAt.toISOString(),
    })),
  };
}
