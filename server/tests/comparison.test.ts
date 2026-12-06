import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

async function createComparisonFixtures() {
  const alpha = await createCompetitor(1, {
    name: 'Alpha Analytics',
    website: 'https://alpha-analytics.example',
    industry: 'Fintech',
    services: ['Market Intelligence', 'API Access'],
    technologies: ['React', 'PostgreSQL'],
  });
  const beta = await createCompetitor(2, {
    name: 'Beta Insights',
    website: 'https://beta-insights.example',
    industry: 'Fintech',
    services: ['Market Intelligence', 'Custom Reporting'],
    technologies: ['React', 'AWS'],
  });
  const gamma = await createCompetitor(3, {
    name: 'Gamma Research',
    website: 'https://gamma-research.example',
    industry: 'Healthtech',
    services: [],
    technologies: ['Vue'],
  });

  return { alpha, beta, gamma };
}

interface ComparisonTagRow {
  id: string;
  name: string;
  competitorIds: string[];
  shared: boolean;
  uniqueTo: string | null;
}

interface ComparisonData {
  competitors: {
    id: string;
    name: string;
    website: string;
    location: string;
    industry: { name: string };
    services: { name: string }[];
  }[];
  services: ComparisonTagRow[];
  technologies: ComparisonTagRow[];
  industries: { name: string; shared: boolean }[];
  summary: {
    competitorCount: number;
    sharedServiceCount: number;
    uniqueServiceCount: number;
    sharedTechnologyCount: number;
    uniqueTechnologyCount: number;
    commonIndustries: { name: string }[];
  };
}

function byName<T extends { name: string }>(rows: T[], name: string): T {
  const row = rows.find((item) => item.name === name);
  if (!row) throw new Error(`Expected comparison row "${name}"`);
  return row;
}

describe('GET /api/comparison', () => {
  it('compares two competitors using their saved services and technologies', async () => {
    const { alpha, beta } = await createComparisonFixtures();

    const response = await api
      .get('/api/comparison')
      .query({ ids: [String(alpha.id), String(beta.id)] });

    expect(response.status).toBe(200);
    const data = response.body.data as ComparisonData;
    expect(data.competitors.map((item: { name: string }) => item.name)).toEqual([
      'Alpha Analytics',
      'Beta Insights',
    ]);
    expect(data.competitors[0]).toMatchObject({
      website: 'https://alpha-analytics.example',
      location: 'London, United Kingdom',
      industry: { name: 'Fintech' },
    });

    const market = byName(data.services, 'Market Intelligence');
    expect(market).toMatchObject({
      shared: true,
      uniqueTo: null,
    });
    expect(market.competitorIds.sort()).toEqual([alpha.id, beta.id].sort());

    const apiAccess = byName(data.services, 'API Access');
    expect(apiAccess).toMatchObject({
      shared: false,
      uniqueTo: alpha.id,
      competitorIds: [alpha.id],
    });

    const reporting = byName(data.services, 'Custom Reporting');
    expect(reporting.uniqueTo).toBe(beta.id);

    const react = byName(data.technologies, 'React');
    expect(react).toMatchObject({ shared: true, uniqueTo: null });
    expect(byName(data.technologies, 'PostgreSQL')).toMatchObject({
      shared: false,
      uniqueTo: alpha.id,
    });
    expect(byName(data.technologies, 'AWS')).toMatchObject({
      shared: false,
      uniqueTo: beta.id,
    });

    expect(data.summary).toMatchObject({
      competitorCount: 2,
      sharedServiceCount: 1,
      uniqueServiceCount: 2,
      sharedTechnologyCount: 1,
      uniqueTechnologyCount: 2,
    });
    expect(data.summary.commonIndustries.map((item: { name: string }) => item.name)).toEqual([
      'Fintech',
    ]);
  });

  it('supports more than two competitors and keeps requested order', async () => {
    const { alpha, beta, gamma } = await createComparisonFixtures();

    const response = await api
      .get('/api/comparison')
      .query({ ids: `${String(gamma.id)},${String(alpha.id)},${String(beta.id)}` });

    expect(response.status).toBe(200);
    const data = response.body.data as ComparisonData;
    expect(data.competitors.map((item: { name: string }) => item.name)).toEqual([
      'Gamma Research',
      'Alpha Analytics',
      'Beta Insights',
    ]);
    expect(data.summary.competitorCount).toBe(3);
    expect(data.industries).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'Fintech', shared: true }),
        expect.objectContaining({ name: 'Healthtech', shared: false }),
      ]),
    );
    expect(byName(data.services, 'Market Intelligence').competitorIds).toHaveLength(2);
  });

  it('handles competitors with no services without dropping the competitor', async () => {
    const { alpha, gamma } = await createComparisonFixtures();

    const response = await api
      .get('/api/comparison')
      .query({ ids: `${String(alpha.id)},${String(gamma.id)}` });

    expect(response.status).toBe(200);
    expect(response.body.data.competitors).toHaveLength(2);
    expect(response.body.data.competitors[1]).toMatchObject({
      name: 'Gamma Research',
      services: [],
    });
    expect(
      (response.body.data.services as ComparisonTagRow[]).every(
        (item) => !item.competitorIds.includes(String(gamma.id)),
      ),
    ).toBe(true);
  });

  it('deduplicates repeated competitor IDs', async () => {
    const { alpha, beta } = await createComparisonFixtures();

    const response = await api
      .get('/api/comparison')
      .query({ ids: [String(alpha.id), String(alpha.id), String(beta.id)] });

    expect(response.status).toBe(200);
    expect(response.body.data.competitors).toHaveLength(2);
  });

  it('rejects invalid competitor IDs with validation details', async () => {
    const response = await api.get('/api/comparison').query({ ids: 'abc' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].path).toContain('ids');
  });

  it('rejects an empty or missing selection', async () => {
    const missing = await api.get('/api/comparison');
    expect(missing.status).toBe(422);
    expect(missing.body.error.code).toBe('VALIDATION_ERROR');

    const empty = await api.get('/api/comparison').query({ ids: '' });
    expect(empty.status).toBe(422);
    expect(empty.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 when a requested competitor does not exist', async () => {
    const { alpha } = await createComparisonFixtures();
    const missingId = 'cmzzzzzzzzzzzzzzzzzzzzzzz';

    const response = await api
      .get('/api/comparison')
      .query({ ids: `${String(alpha.id)},${missingId}` });

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('COMPETITORS_NOT_FOUND');
    expect(response.body.error.details).toEqual([
      { path: 'ids', message: `Competitor ${missingId} was not found` },
    ]);
  });

  it('rejects more than twenty competitors at once', async () => {
    const ids = Array.from(
      { length: 21 },
      (_, index) => `cmcompare${String(index).padStart(3, '0')}`,
    );
    const response = await api.get('/api/comparison').query({ ids: ids.join(',') });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
