import { AppError } from '../../lib/app-error.js';
import { getCompetitorsByIds } from '../competitors/competitor.service.js';
import type { CompetitorDto } from '../competitors/competitor.service.js';

export interface ComparisonTag {
  id: string;
  name: string;
  competitorIds: string[];
  /** Offered by more than one selected competitor. */
  shared: boolean;
  /** Competitor ID when exactly one selected competitor offers this item. */
  uniqueTo: string | null;
}

export interface IndustryComparison {
  id: string;
  name: string;
  competitorIds: string[];
  shared: boolean;
}

export interface ComparisonResult {
  competitors: CompetitorDto[];
  services: ComparisonTag[];
  technologies: ComparisonTag[];
  industries: IndustryComparison[];
  summary: {
    competitorCount: number;
    sharedServiceCount: number;
    uniqueServiceCount: number;
    sharedTechnologyCount: number;
    uniqueTechnologyCount: number;
    commonIndustries: IndustryComparison[];
  };
}

function buildTagRows(
  competitors: CompetitorDto[],
  pick: (competitor: CompetitorDto) => { id: string; name: string }[],
): ComparisonTag[] {
  const byId = new Map<string, { id: string; name: string; competitorIds: string[] }>();

  for (const competitor of competitors) {
    for (const tag of pick(competitor)) {
      const existing = byId.get(tag.id);
      if (existing) {
        if (!existing.competitorIds.includes(competitor.id)) {
          existing.competitorIds.push(competitor.id);
        }
      } else {
        byId.set(tag.id, { id: tag.id, name: tag.name, competitorIds: [competitor.id] });
      }
    }
  }

  return [...byId.values()]
    .map((tag) => ({
      ...tag,
      shared: tag.competitorIds.length > 1,
      uniqueTo: tag.competitorIds.length === 1 ? (tag.competitorIds[0] ?? null) : null,
    }))
    .sort(
      (a, b) =>
        b.competitorIds.length - a.competitorIds.length ||
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    );
}

function buildIndustryRows(competitors: CompetitorDto[]): IndustryComparison[] {
  const byId = new Map<string, { id: string; name: string; competitorIds: string[] }>();

  for (const competitor of competitors) {
    const existing = byId.get(competitor.industry.id);
    if (existing) {
      existing.competitorIds.push(competitor.id);
    } else {
      byId.set(competitor.industry.id, {
        id: competitor.industry.id,
        name: competitor.industry.name,
        competitorIds: [competitor.id],
      });
    }
  }

  return [...byId.values()]
    .map((industry) => ({ ...industry, shared: industry.competitorIds.length > 1 }))
    .sort(
      (a, b) =>
        b.competitorIds.length - a.competitorIds.length ||
        a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    );
}

/**
 * Builds a comparison strictly from persisted competitor records. All shared
 * and unique classifications are derived from the selected IDs.
 */
export async function compareCompetitors(ids: string[]): Promise<ComparisonResult> {
  const requestedIds = [...new Set(ids)];
  const competitors = await getCompetitorsByIds(requestedIds);

  if (competitors.length !== requestedIds.length) {
    const found = new Set(competitors.map((competitor) => competitor.id));
    const missing = requestedIds.filter((id) => !found.has(id));

    throw new AppError(
      404,
      'COMPETITORS_NOT_FOUND',
      'One or more selected competitors could not be found',
      missing.map((id) => ({ path: 'ids', message: `Competitor ${id} was not found` })),
    );
  }

  const services = buildTagRows(competitors, (competitor) => competitor.services);
  const technologies = buildTagRows(competitors, (competitor) => competitor.technologies);
  const industries = buildIndustryRows(competitors);

  return {
    competitors,
    services,
    technologies,
    industries,
    summary: {
      competitorCount: competitors.length,
      sharedServiceCount: services.filter((service) => service.shared).length,
      uniqueServiceCount: services.filter((service) => !service.shared).length,
      sharedTechnologyCount: technologies.filter((technology) => technology.shared).length,
      uniqueTechnologyCount: technologies.filter((technology) => !technology.shared).length,
      commonIndustries: industries.filter((industry) => industry.shared),
    },
  };
}
