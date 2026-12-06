import { Prisma } from '../../generated/prisma/client.js';
import { AppError } from '../../lib/app-error.js';
import { toNameKey } from '../../lib/normalize.js';
import { prisma } from '../../lib/prisma.js';
import type {
  CompetitorListQuery,
  CreateCompetitorInput,
  UpdateCompetitorInput,
} from './competitor.schemas.js';

export interface CompetitorDto {
  id: string;
  name: string;
  website: string;
  location: string;
  description: string;
  industry: { id: string; name: string };
  services: { id: string; name: string }[];
  technologies: { id: string; name: string }[];
  createdAt: string;
  updatedAt: string;
}

const competitorInclude = {
  industry: { select: { id: true, name: true } },
  services: {
    select: { service: { select: { id: true, name: true } } },
    orderBy: { service: { name: 'asc' } },
  },
  technologies: {
    select: { technology: { select: { id: true, name: true } } },
    orderBy: { technology: { name: 'asc' } },
  },
} satisfies Prisma.CompetitorInclude;

type CompetitorRecord = Prisma.CompetitorGetPayload<{ include: typeof competitorInclude }>;

function serialize(record: CompetitorRecord): CompetitorDto {
  return {
    id: record.id,
    name: record.name,
    website: record.website,
    location: record.location,
    description: record.description,
    industry: record.industry,
    services: record.services.map((join) => join.service),
    technologies: record.technologies.map((join) => join.technology),
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

function buildWhere(query: CompetitorListQuery): Prisma.CompetitorWhereInput {
  const filters: Prisma.CompetitorWhereInput[] = [];

  if (query.search) {
    const term = query.search;
    filters.push({
      OR: [
        { name: { contains: term, mode: 'insensitive' } },
        { industry: { name: { contains: term, mode: 'insensitive' } } },
        { services: { some: { service: { name: { contains: term, mode: 'insensitive' } } } } },
        {
          technologies: {
            some: { technology: { name: { contains: term, mode: 'insensitive' } } },
          },
        },
      ],
    });
  }

  if (query.industry) {
    filters.push({ industry: { name: { equals: query.industry, mode: 'insensitive' } } });
  }

  if (query.service) {
    filters.push({
      services: { some: { service: { name: { equals: query.service, mode: 'insensitive' } } } },
    });
  }

  if (query.technology) {
    filters.push({
      technologies: {
        some: { technology: { name: { equals: query.technology, mode: 'insensitive' } } },
      },
    });
  }

  return filters.length ? { AND: filters } : {};
}

function nestedServiceCreates(services: string[]) {
  return services.map((name) => ({
    service: {
      connectOrCreate: {
        where: { nameKey: toNameKey(name) },
        create: { name, nameKey: toNameKey(name) },
      },
    },
  }));
}

function nestedTechnologyCreates(technologies: string[]) {
  return technologies.map((name) => ({
    technology: {
      connectOrCreate: {
        where: { nameKey: toNameKey(name) },
        create: { name, nameKey: toNameKey(name) },
      },
    },
  }));
}

async function upsertIndustry(tx: Prisma.TransactionClient, name: string): Promise<{ id: string }> {
  const nameKey = toNameKey(name);
  return tx.industry.upsert({
    where: { nameKey },
    update: {},
    create: { name: name.trim(), nameKey },
    select: { id: true },
  });
}

/**
 * Catalog rows are created on demand, so they must be removed again once no
 * competitor references them. Otherwise deleted/renamed tags linger in the
 * filter options and inflate catalog counts.
 */
async function pruneUnusedCatalogs(
  tx: Prisma.TransactionClient,
  scope: { industries: boolean; services: boolean; technologies: boolean },
): Promise<void> {
  if (scope.services) {
    await tx.service.deleteMany({ where: { competitors: { none: {} } } });
  }
  if (scope.technologies) {
    await tx.technology.deleteMany({ where: { competitors: { none: {} } } });
  }
  if (scope.industries) {
    await tx.industry.deleteMany({ where: { competitors: { none: {} } } });
  }
}

export async function listCompetitors(query: CompetitorListQuery) {
  const where = buildWhere(query);
  const skip = (query.page - 1) * query.limit;

  const [total, records] = await prisma.$transaction([
    prisma.competitor.count({ where }),
    prisma.competitor.findMany({
      where,
      include: competitorInclude,
      orderBy: { [query.sort]: query.order },
      skip,
      take: query.limit,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    data: records.map(serialize),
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

export async function getCompetitor(id: string): Promise<CompetitorDto> {
  const record = await prisma.competitor.findUnique({
    where: { id },
    include: competitorInclude,
  });

  if (!record) throw AppError.notFound('Competitor not found');
  return serialize(record);
}

/**
 * Fetches competitors for comparison while preserving the caller's order.
 * Missing IDs are omitted; the comparison service reports them together.
 */
export async function getCompetitorsByIds(ids: string[]): Promise<CompetitorDto[]> {
  if (ids.length === 0) return [];

  const records = await prisma.competitor.findMany({
    where: { id: { in: ids } },
    include: competitorInclude,
  });
  const byId = new Map(records.map((record) => [record.id, serialize(record)]));

  return ids.flatMap((id) => {
    const competitor = byId.get(id);
    return competitor ? [competitor] : [];
  });
}

export async function createCompetitor(input: CreateCompetitorInput): Promise<CompetitorDto> {
  const record = await prisma.$transaction(async (tx) => {
    const industry = await upsertIndustry(tx, input.industry);

    return tx.competitor.create({
      data: {
        name: input.name,
        nameKey: toNameKey(input.name),
        website: input.website,
        location: input.location,
        description: input.description,
        industryId: industry.id,
        services: { create: nestedServiceCreates(input.services) },
        technologies: { create: nestedTechnologyCreates(input.technologies) },
      },
      include: competitorInclude,
    });
  });

  return serialize(record);
}

export async function updateCompetitor(
  id: string,
  input: UpdateCompetitorInput,
): Promise<CompetitorDto> {
  const exists = await prisma.competitor.findUnique({ where: { id }, select: { id: true } });
  if (!exists) throw AppError.notFound('Competitor not found');

  const record = await prisma.$transaction(async (tx) => {
    const industry = input.industry ? await upsertIndustry(tx, input.industry) : null;

    const updated = await tx.competitor.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name, nameKey: toNameKey(input.name) }),
        ...(input.website !== undefined && { website: input.website }),
        ...(input.location !== undefined && { location: input.location }),
        ...(input.description !== undefined && { description: input.description }),
        ...(industry && { industryId: industry.id }),
        ...(input.services !== undefined && {
          services: {
            deleteMany: {},
            create: nestedServiceCreates(input.services),
          },
        }),
        ...(input.technologies !== undefined && {
          technologies: {
            deleteMany: {},
            create: nestedTechnologyCreates(input.technologies),
          },
        }),
      },
      include: competitorInclude,
    });

    await pruneUnusedCatalogs(tx, {
      industries: input.industry !== undefined,
      services: input.services !== undefined,
      technologies: input.technologies !== undefined,
    });

    return updated;
  });

  return serialize(record);
}

export async function deleteCompetitor(id: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const exists = await tx.competitor.findUnique({ where: { id }, select: { id: true } });
    if (!exists) throw AppError.notFound('Competitor not found');

    await tx.competitor.delete({ where: { id } });

    // Keep the catalog clean when the last competitor using a tag is removed.
    await pruneUnusedCatalogs(tx, {
      industries: true,
      services: true,
      technologies: true,
    });
  });
}
