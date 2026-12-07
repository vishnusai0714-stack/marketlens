import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';

export interface IndustrySummary {
  industryId: string;
  industry: string;
  competitorCount: number;
  topServices: { name: string; count: number }[];
  topTechnologies: { name: string; count: number }[];
}

export interface CompetitorDistribution {
  industry: string;
  count: number;
}

export interface PopularItem {
  name: string;
  count: number;
}

export interface CompetitiveGap {
  industry: string;
  sharedCapabilities: string[];
  uniqueCapabilities: { competitor: string; capabilities: string[] }[];
  gapOpportunities: string[];
}

export interface CategoryResearchSummary {
  industry: string;
  competitorCount: number;
  averageConfidence: number;
  verifiedRatio: number;
  recentActivityCount: number;
}

function zeroPad(value: number): string {
  return String(value).padStart(2, '0');
}

export async function getIndustrySummaries(): Promise<IndustrySummary[]> {
  const industries = await prisma.industry.findMany({
    include: {
      competitors: {
        include: {
          services: { include: { service: { select: { name: true } } } },
          technologies: { include: { technology: { select: { name: true } } } },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return industries.map((industry) => {
    const serviceCounts = new Map<string, number>();
    const technologyCounts = new Map<string, number>();

    for (const competitor of industry.competitors) {
      for (const cs of competitor.services) {
        serviceCounts.set(cs.service.name, (serviceCounts.get(cs.service.name) ?? 0) + 1);
      }
      for (const ct of competitor.technologies) {
        technologyCounts.set(
          ct.technology.name,
          (technologyCounts.get(ct.technology.name) ?? 0) + 1,
        );
      }
    }

    const topServices = [...serviceCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8);

    const topTechnologies = [...technologyCounts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 8);

    return {
      industryId: industry.id,
      industry: industry.name,
      competitorCount: industry.competitors.length,
      topServices,
      topTechnologies,
    };
  });
}

export async function getCompetitorDistribution(): Promise<CompetitorDistribution[]> {
  const industries = await prisma.industry.findMany({
    include: {
      _count: { select: { competitors: true } },
    },
    orderBy: { competitors: { _count: 'desc' } },
  });

  return industries.map((industry) => ({
    industry: industry.name,
    count: industry._count.competitors,
  }));
}

export async function getPopularServices(): Promise<PopularItem[]> {
  const services = await prisma.service.findMany({
    include: {
      _count: { select: { competitors: true } },
    },
    orderBy: { competitors: { _count: 'desc' } },
    take: 15,
  });

  return services.map((service) => ({
    name: service.name,
    count: service._count.competitors,
  }));
}

export async function getPopularTechnologies(): Promise<PopularItem[]> {
  const technologies = await prisma.technology.findMany({
    include: {
      _count: { select: { competitors: true } },
    },
    orderBy: { competitors: { _count: 'desc' } },
    take: 15,
  });

  return technologies.map((technology) => ({
    name: technology.name,
    count: technology._count.competitors,
  }));
}

export async function getCompetitiveGaps(): Promise<CompetitiveGap[]> {
  const industries = await prisma.industry.findMany({
    include: {
      competitors: {
        include: {
          services: { include: { service: { select: { name: true } } } },
          technologies: { include: { technology: { select: { name: true } } } },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  const gaps: CompetitiveGap[] = [];

  for (const industry of industries) {
    if (industry.competitors.length < 2) continue;

    const serviceCounts = new Map<string, { count: number; owners: string[] }>();
    const technologyCounts = new Map<string, { count: number; owners: string[] }>();

    for (const competitor of industry.competitors) {
      for (const cs of competitor.services) {
        const entry = serviceCounts.get(cs.service.name) ?? { count: 0, owners: [] };
        entry.count += 1;
        entry.owners.push(competitor.name);
        serviceCounts.set(cs.service.name, entry);
      }
      for (const ct of competitor.technologies) {
        const entry = technologyCounts.get(ct.technology.name) ?? {
          count: 0,
          owners: [],
        };
        entry.count += 1;
        entry.owners.push(competitor.name);
        technologyCounts.set(ct.technology.name, entry);
      }
    }

    const totalCompetitors = industry.competitors.length;
    const sharedCapabilities = [
      ...[...serviceCounts.entries()]
        .filter(([, entry]) => entry.count === totalCompetitors)
        .map(([name]) => name),
      ...[...technologyCounts.entries()]
        .filter(([, entry]) => entry.count === totalCompetitors)
        .map(([name]) => name),
    ].sort();

    const uniqueCapabilities: { competitor: string; capabilities: string[] }[] = [];
    const gapOpportunities: string[] = [];

    for (const competitor of industry.competitors) {
      const unique: string[] = [];
      for (const cs of competitor.services) {
        const entry = serviceCounts.get(cs.service.name);
        if (entry && entry.count === 1) unique.push(cs.service.name);
      }
      for (const ct of competitor.technologies) {
        const entry = technologyCounts.get(ct.technology.name);
        if (entry && entry.count === 1) unique.push(ct.technology.name);
      }
      if (unique.length > 0) {
        uniqueCapabilities.push({ competitor: competitor.name, capabilities: unique.sort() });
      }
    }

    // Capabilities present in some but not all competitors represent gaps/opportunities.
    for (const [name, entry] of serviceCounts) {
      if (entry.count < totalCompetitors) {
        gapOpportunities.push(name);
      }
    }
    for (const [name, entry] of technologyCounts) {
      if (entry.count < totalCompetitors) {
        gapOpportunities.push(name);
      }
    }

    gaps.push({
      industry: industry.name,
      sharedCapabilities,
      uniqueCapabilities,
      gapOpportunities: gapOpportunities.sort(),
    });
  }

  return gaps;
}

export async function getCategoryResearchSummaries(): Promise<CategoryResearchSummary[]> {
  const industries = await prisma.industry.findMany({
    include: {
      competitors: {
        include: {
          researchNotes: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return industries.map((industry) => {
    let totalNotes = 0;
    let verifiedNotes = 0;
    let totalConfidence = 0;

    for (const competitor of industry.competitors) {
      for (const note of competitor.researchNotes) {
        totalNotes += 1;
        if (note.verification === 'VERIFIED') verifiedNotes += 1;
        totalConfidence += note.confidence === 'HIGH' ? 2 : note.confidence === 'MEDIUM' ? 1 : 0;
      }
    }

    const averageConfidence = totalNotes
      ? Math.round((totalConfidence / totalNotes) * 20) / 20
      : 0;
    const verifiedRatio = totalNotes ? verifiedNotes / totalNotes : 0;

    return {
      industry: industry.name,
      competitorCount: industry.competitors.length,
      averageConfidence,
      verifiedRatio,
      recentActivityCount: totalNotes,
    };
  });
}
