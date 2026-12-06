import { prisma } from '../../lib/prisma.js';

export interface CatalogItem {
  id: string;
  name: string;
  count: number;
}

export interface MetaResponse {
  industries: CatalogItem[];
  services: CatalogItem[];
  technologies: CatalogItem[];
}

export async function getMeta(): Promise<MetaResponse> {
  const [industries, services, technologies] = await Promise.all([
    prisma.industry.findMany({
      include: { _count: { select: { competitors: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.service.findMany({
      include: { _count: { select: { competitors: true } } },
      orderBy: { name: 'asc' },
    }),
    prisma.technology.findMany({
      include: { _count: { select: { competitors: true } } },
      orderBy: { name: 'asc' },
    }),
  ]);

  const toItem = (row: { id: string; name: string; _count: { competitors: number } }): CatalogItem => ({
    id: row.id,
    name: row.name,
    count: row._count.competitors,
  });

  return {
    industries: industries.map(toItem),
    services: services.map(toItem),
    technologies: technologies.map(toItem),
  };
}
