import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

export interface DashboardStats {
  totalTrends: number;
  emergingTrends: number;
  growingTrends: number;
  stableTrends: number;
  decliningTrends: number;
  totalOpportunities: number;
  highPotentialOpportunities: number;
  mediumPotentialOpportunities: number;
  lowPotentialOpportunities: number;
  opportunitiesUnderEvaluation: number;
  mostActiveIndustries: { industry: string; competitorCount: number }[];
  popularTechnologies: { name: string; count: number }[];
  competitiveGaps: { industry: string; gapCount: number }[];
}

export interface TrendDistribution {
  status: string;
  count: number;
}

export interface OpportunityScoreDistribution {
  range: string;
  count: number;
}

export interface RecentActivity {
  id: string;
  type: 'trend' | 'opportunity';
  title: string;
  status: string;
  updatedAt: string;
}

export interface TopOpportunity {
  id: string;
  title: string;
  score: number;
  potential: string;
  industry: string;
}

export interface RecentlyUpdatedTrend {
  id: string;
  title: string;
  status: string;
  industry: string;
  updatedAt: string;
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    totalTrends,
    trendsByStatus,
    totalOpportunities,
    opportunitiesByStatus,
    opportunitiesByScore,
    industries,
    technologies,
    trendsByIndustryRaw,
  ] = await Promise.all([
    prisma.marketTrend.count(),
    prisma.marketTrend.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.opportunity.count(),
    prisma.opportunity.groupBy({
      by: ['status'],
      _count: { status: true },
    }),
    prisma.opportunity.groupBy({
      by: ['score'],
      _count: { score: true },
    }),
    prisma.industry.findMany({
      include: { _count: { select: { competitors: true } } },
      orderBy: { competitors: { _count: 'desc' } },
      take: 6,
    }),
    prisma.technology.findMany({
      include: { _count: { select: { competitors: true } } },
      orderBy: { competitors: { _count: 'desc' } },
      take: 8,
    }),
    prisma.marketTrend.groupBy({
      by: ['industryId'],
      _count: { industryId: true },
      orderBy: { _count: { industryId: 'desc' } },
      take: 6,
    }),
  ]);

  const statusMap = new Map(
    trendsByStatus.map((item) => [item.status, item._count.status]),
  );
  const opportunityStatusMap = new Map(
    opportunitiesByStatus.map((item) => [item.status, item._count.status]),
  );

  // Score distribution buckets
  const high = opportunitiesByScore.filter(
    (item) => item.score >= 70,
  ).reduce((sum, item) => sum + item._count.score, 0);
  const medium = opportunitiesByScore.filter(
    (item) => item.score >= 40 && item.score < 70,
  ).reduce((sum, item) => sum + item._count.score, 0);
  const low = opportunitiesByScore.filter(
    (item) => item.score < 40,
  ).reduce((sum, item) => sum + item._count.score, 0);

  const trendsByIndustry = [...trendsByIndustryRaw].sort(
    (a, b) => b._count.industryId - a._count.industryId,
  );

  const industryIds = trendsByIndustry.map((item) => item.industryId);
  const industryNames = await prisma.industry.findMany({
    where: { id: { in: industryIds } },
    select: { id: true, name: true },
  });
  const industryNameMap = new Map(industryNames.map((i) => [i.id, i.name]));

  return {
    totalTrends,
    emergingTrends: statusMap.get('EMERGING') ?? 0,
    growingTrends: statusMap.get('GROWING') ?? 0,
    stableTrends: statusMap.get('STABLE') ?? 0,
    decliningTrends: statusMap.get('DECLINING') ?? 0,
    totalOpportunities,
    highPotentialOpportunities: high,
    mediumPotentialOpportunities: medium,
    lowPotentialOpportunities: low,
    opportunitiesUnderEvaluation:
      opportunityStatusMap.get('UNDER_EVALUATION') ?? 0,
    mostActiveIndustries: industries.map((industry) => ({
      industry: industry.name,
      competitorCount: industry._count.competitors,
    })),
    popularTechnologies: technologies.map((technology) => ({
      name: technology.name,
      count: technology._count.competitors,
    })),
    competitiveGaps: trendsByIndustry.map((item) => ({
      industry: industryNameMap.get(item.industryId) ?? 'Unknown',
      gapCount: item._count.industryId,
    })),
  };
}

export async function getTrendDistribution(): Promise<TrendDistribution[]> {
  const records = await prisma.marketTrend.groupBy({
    by: ['status'],
    _count: { status: true },
    orderBy: { status: 'asc' },
  });

  return records.map((item) => ({
    status: item.status,
    count: item._count.status,
  })) as TrendDistribution[];
}

export async function getOpportunityScoreDistribution(): Promise<OpportunityScoreDistribution[]> {
  const records = await prisma.opportunity.groupBy({
    by: ['score'],
    _count: { score: true },
  });

  const buckets: Record<string, number> = {
    '0-39': 0,
    '40-69': 0,
    '70-100': 0,
  };

  for (const item of records) {
    const score = item.score;
    const count = item._count?.score ?? 0;
    if (score < 40) buckets['0-39'] = (buckets['0-39'] ?? 0) + count;
    else if (score < 70) buckets['40-69'] = (buckets['40-69'] ?? 0) + count;
    else buckets['70-100'] = (buckets['70-100'] ?? 0) + count;
  }

  return Object.entries(buckets).map(([range, count]) => ({ range, count }));
}

export async function getRecentActivity(): Promise<RecentActivity[]> {
  const [trends, opportunities] = await Promise.all([
    prisma.marketTrend.findMany({
      orderBy: { lastUpdated: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        lastUpdated: true,
      },
    }),
    prisma.opportunity.findMany({
      orderBy: { updatedAt: 'desc' },
      take: 5,
      select: {
        id: true,
        title: true,
        status: true,
        score: true,
        updatedAt: true,
      },
    }),
  ]);

  const activity: RecentActivity[] = [
    ...trends.map((t) => ({
      id: t.id,
      type: 'trend' as const,
      title: t.title,
      status: t.status,
      updatedAt: t.lastUpdated.toISOString(),
    })),
    ...opportunities.map((o) => ({
      id: o.id,
      type: 'opportunity' as const,
      title: o.title,
      status: `${o.status} (score ${o.score})`,
      updatedAt: o.updatedAt.toISOString(),
    })),
  ];

  return activity
    .sort((a, b) => (b.updatedAt > a.updatedAt ? 1 : -1))
    .slice(0, 10);
}

export async function getTopOpportunities(): Promise<TopOpportunity[]> {
  const records = await prisma.opportunity.findMany({
    orderBy: { score: 'desc' },
    take: 8,
    include: { industry: { select: { name: true } } },
  });

  return records.map((record) => ({
    id: record.id,
    title: record.title,
    score: record.score,
    potential: record.score >= 70 ? 'High' : record.score >= 40 ? 'Medium' : 'Low',
    industry: record.industry.name,
  })) as TopOpportunity[];
}

export async function getRecentlyUpdatedTrends(): Promise<RecentlyUpdatedTrend[]> {
  const records = await prisma.marketTrend.findMany({
    orderBy: { lastUpdated: 'desc' },
    take: 8,
    include: { industry: { select: { name: true } } },
  });

  return records.map((record) => ({
    id: record.id,
    title: record.title,
    status: record.status,
    industry: record.industry.name,
    updatedAt: record.lastUpdated.toISOString(),
  })) as RecentlyUpdatedTrend[];
}
