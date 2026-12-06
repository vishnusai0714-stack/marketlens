import { prisma } from '../../lib/prisma.js';
import type { CatalogItem } from '../meta/meta.service.js';

export interface DashboardStats {
  totals: {
    competitors: number;
    industries: number;
    services: number;
    technologies: number;
  };
  byIndustry: CatalogItem[];
  topServices: CatalogItem[];
  recentCompetitors: {
    id: string;
    name: string;
    website: string;
    industry: { id: string; name: string };
    createdAt: string;
  }[];
}

/**
 * Every value is derived from the database on each request — no static metrics.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [competitorCount, industryRows, serviceRows, technologyRows, recentRecords] =
    await prisma.$transaction([
      prisma.competitor.count(),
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
      prisma.competitor.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          website: true,
          createdAt: true,
          industry: { select: { id: true, name: true } },
        },
      }),
    ]);

  const byIndustry = industryRows
    .map((row) => ({ id: row.id, name: row.name, count: row._count.competitors }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const topServices = serviceRows
    .map((row) => ({ id: row.id, name: row.name, count: row._count.competitors }))
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 6);

  return {
    totals: {
      competitors: competitorCount,
      industries: byIndustry.length,
      services: serviceRows.filter((row) => row._count.competitors > 0).length,
      technologies: technologyRows.filter((row) => row._count.competitors > 0).length,
    },
    byIndustry,
    topServices,
    recentCompetitors: recentRecords.map((record) => ({
      id: record.id,
      name: record.name,
      website: record.website,
      industry: record.industry,
      createdAt: record.createdAt.toISOString(),
    })),
  };
}
