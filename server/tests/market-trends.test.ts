import { beforeEach, describe, expect, it } from 'vitest';
import { api, competitorPayload, createCompetitor, resetDatabase } from './helpers.js';
import { prisma } from '../src/lib/prisma.js';

beforeEach(resetDatabase);

let fintechId: string;
let healthcareId: string;

beforeEach(async () => {
  fintechId = (await prisma.industry.upsert({
    where: { nameKey: 'fintech' },
    update: {},
    create: { name: 'Fintech', nameKey: 'fintech' },
  })).id;
  healthcareId = (await prisma.industry.upsert({
    where: { nameKey: 'healthcare' },
    update: {},
    create: { name: 'Healthcare', nameKey: 'healthcare' },
  })).id;
});

const trendPayload = (overrides: Record<string, unknown> = {}) => ({
  title: 'AI-driven pricing models',
  description: 'Dynamic pricing systems using real-time market signals.',
  industryId: fintechId,
  category: 'Pricing',
  status: 'EMERGING',
  origin: 'HUMAN_RESEARCH',
  confidence: 'MEDIUM',
  verification: 'UNVERIFIED',
  sourceUrl: 'https://example.com/report',
  sourceTitle: 'Pricing Report',
  ...overrides,
});

async function createTrend(overrides: Record<string, unknown> = {}) {
  const response = await api.post('/api/market-trends').send(trendPayload(overrides));
  if (response.status !== 201) {
    throw new Error(`Trend creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

describe('POST /api/market-trends', () => {
  it('creates a market trend with valid input', async () => {
    const trend = await createTrend();
    expect(trend.title).toBe('AI-driven pricing models');
    expect(trend.category).toBe('Pricing');
    expect(trend.status).toBe('EMERGING');
    expect(trend.origin).toBe('HUMAN_RESEARCH');
    expect(trend.confidence).toBe('MEDIUM');
    expect(trend.industry.name).toBe('Fintech');
    expect(new Date(trend.firstObserved).toString()).not.toBe('Invalid Date');
    expect(new Date(trend.lastUpdated).toString()).not.toBe('Invalid Date');
    expect(trend.competitors).toEqual([]);
  });

  it('rejects invalid input with field-level details', async () => {
    const response = await api.post('/api/market-trends').send({
      title: 'A',
      description: 'too short',
      industryId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
      category: '',
    });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const paths = response.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toContain('title');
    expect(paths).toContain('description');
    expect(paths).toContain('category');
  });

  it('rejects unknown fields', async () => {
    const response = await api.post('/api/market-trends').send({
      ...trendPayload(),
      fakeField: 'nope',
    });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects creation for an unknown industry', async () => {
    const response = await api.post('/api/market-trends').send({
      ...trendPayload(),
      industryId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
    });
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('associates multiple competitors with a trend', async () => {
    const comp1 = await createCompetitor(1, { industry: 'Fintech' });
    const comp2 = await createCompetitor(2, { industry: 'Fintech' });
    const response = await api.post('/api/market-trends').send({
      ...trendPayload(),
      competitorIds: [comp1.id as string, comp2.id as string],
    });
    expect(response.status).toBe(201);
    expect(response.body.data.competitors).toHaveLength(2);
  });

  it('rejects associate of an unknown competitor', async () => {
    const response = await api.post('/api/market-trends').send({
      ...trendPayload(),
      competitorIds: ['cmzzzzzzzzzzzzzzzzzzzzzzzzz'],
    });
    expect(response.status).toBe(404);
  });
});

describe('GET /api/market-trends', () => {
  it('returns a paginated list with metadata', async () => {
    await createTrend({ title: 'Trend One' });
    await createTrend({ title: 'Trend Two' });
    await createTrend({ title: 'Trend Three' });

    const response = await api.get('/api/market-trends?limit=2&page=1&sort=title&order=asc');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.meta).toMatchObject({
      page: 1, limit: 2, total: 3, totalPages: 2, hasNextPage: true, hasPreviousPage: false,
    });
  });

  it('rejects invalid pagination and sort parameters', async () => {
    expect((await api.get('/api/market-trends?page=0')).status).toBe(422);
    expect((await api.get('/api/market-trends?limit=500')).status).toBe(422);
    expect((await api.get('/api/market-trends?sort=password')).status).toBe(422);
  });

  it('searches across title, description and category', async () => {
    await createTrend({ title: 'AlphaSoft Pricing', category: 'Pricing' });
    await createTrend({ title: 'BetaLabs Growth', category: 'Growth' });

    const byName = await api.get('/api/market-trends?search=alpha');
    expect(byName.body.data.map((t: { title: string }) => t.title)).toEqual(['AlphaSoft Pricing']);

    const byCategory = await api.get('/api/market-trends?category=Pricing');
    expect(byCategory.body.meta.total).toBe(1);

    const noResults = await api.get('/api/market-trends?search=does-not-exist');
    expect(noResults.body.data).toEqual([]);
    expect(noResults.body.meta.total).toBe(0);
  });

  it('filters by status, origin, confidence and verification', async () => {
    await createTrend({ status: 'GROWING', origin: 'AI_GENERATED' });
    await createTrend({ status: 'DECLINING', confidence: 'HIGH' });

    expect((await api.get('/api/market-trends?status=GROWING')).body.meta.total).toBe(1);
    expect((await api.get('/api/market-trends?origin=AI_GENERATED')).body.meta.total).toBe(1);
    expect((await api.get('/api/market-trends?confidence=HIGH')).body.meta.total).toBe(1);
  });

  it('filters by competitor association', async () => {
    const comp = await createCompetitor(1, { industry: 'Fintech' });
    await createTrend({ competitorIds: [comp.id as string] });
    await createTrend();

    const filtered = await api.get(`/api/market-trends?competitorId=${comp.id}`);
    expect(filtered.body.meta.total).toBe(1);
  });
});

describe('GET /api/market-trends/:id', () => {
  it('returns a market trend by id', async () => {
    const trend = await createTrend();
    const response = await api.get(`/api/market-trends/${trend.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(trend.id);
    expect(response.body.data.competitors).toEqual([]);
  });

  it('returns 404 for unknown id and 422 for malformed id', async () => {
    const missing = await api.get('/api/market-trends/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const malformed = await api.get('/api/market-trends/abc');
    expect(malformed.status).toBe(422);
  });
});

describe('PATCH /api/market-trends/:id', () => {
  it('updates only the supplied fields', async () => {
    const trend = await createTrend();
    const response = await api.patch(`/api/market-trends/${trend.id}`).send({
      title: 'Updated Pricing Trend',
      status: 'GROWING',
    });
    expect(response.status).toBe(200);
    expect(response.body.data.title).toBe('Updated Pricing Trend');
    expect(response.body.data.status).toBe('GROWING');
    expect(response.body.data.category).toBe('Pricing');
  });

  it('rejects empty updates and unknown ids', async () => {
    const trend = await createTrend();
    const empty = await api.patch(`/api/market-trends/${trend.id}`).send({});
    expect(empty.status).toBe(422);

    const missing = await api.patch('/api/market-trends/cmzzzzzzzzzzzzzzzzzzzzzzzzz').send({
      title: 'Ghost',
    });
    expect(missing.status).toBe(404);
  });
});

describe('DELETE /api/market-trends/:id', () => {
  it('deletes a market trend and returns 204', async () => {
    const trend = await createTrend();
    const response = await api.delete(`/api/market-trends/${trend.id}`);
    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const missing = await api.get(`/api/market-trends/${trend.id}`);
    expect(missing.status).toBe(404);

    const secondDelete = await api.delete(`/api/market-trends/${trend.id}`);
    expect(secondDelete.status).toBe(404);
  });
});

describe('GET /api/market-trends/stats', () => {
  it('returns trend statistics', async () => {
    await createTrend({ status: 'EMERGING' });
    await createTrend({ status: 'GROWING' });
    await createTrend({ status: 'DECLINING' });

    const response = await api.get('/api/market-trends/stats');
    expect(response.status).toBe(200);
    expect(response.body.data.total).toBe(3);
    expect(response.body.data.byStatus).toHaveLength(3);
  });
});
