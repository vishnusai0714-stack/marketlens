import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';
import { prisma } from '../src/lib/prisma.js';

beforeEach(resetDatabase);

let fintechId: string;

beforeEach(async () => {
  fintechId = (await prisma.industry.upsert({
    where: { nameKey: 'fintech' },
    update: {},
    create: { name: 'Fintech', nameKey: 'fintech' },
  })).id;
});

async function createTrend(overrides: Record<string, unknown> = {}) {
  const response = await api.post('/api/market-trends').send({
    title: 'Embedded finance',
    description: 'Finance services embedded into non-financial platforms.',
    industryId: fintechId,
    category: 'Banking',
    status: 'GROWING',
    origin: 'HUMAN_RESEARCH',
    ...overrides,
  });
  if (response.status !== 201) {
    throw new Error(`Trend creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

async function createOpportunity(overrides: Record<string, unknown> = {}) {
  const { score, ...rest } = overrides as { score?: number };
  const response = await api.post('/api/opportunities').send({
    title: 'Open banking API expansion',
    description: 'Build a unified API layer for third-party banking integrations.',
    marketProblem: 'Banks lack a standardized way to expose account data to fintechs.',
    proposedOpportunity: 'Launch a developer portal.',
    industryId: fintechId,
    status: 'VALIDATED',
    ...rest,
  });
  if (response.status !== 201) {
    throw new Error(`Opportunity creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  const opportunity = response.body.data;
  if (score !== undefined) {
    const dim = score / 10;
    await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: dim,
      competitiveIntensity: dim,
      marketGap: dim,
      growthPotential: dim,
      evidenceConfidence: dim,
    });
  }
  return opportunity;
}

describe('GET /api/market-intelligence/stats', () => {
  it('returns dashboard statistics', async () => {
    await createTrend({ status: 'EMERGING' });
    await createTrend({ status: 'STABLE' });
    await createOpportunity();
    await createOpportunity({ score: 80 });

    const response = await api.get('/api/market-intelligence/stats');
    expect(response.status).toBe(200);
    const stats = response.body.data;
    expect(stats.totalTrends).toBe(2);
    expect(stats.emergingTrends).toBe(1);
    expect(stats.totalOpportunities).toBe(2);
    expect(stats.highPotentialOpportunities).toBe(1);
    expect(Array.isArray(stats.mostActiveIndustries)).toBe(true);
    expect(Array.isArray(stats.popularTechnologies)).toBe(true);
    expect(Array.isArray(stats.competitiveGaps)).toBe(true);
  });

  it('works with empty data', async () => {
    const response = await api.get('/api/market-intelligence/stats');
    expect(response.status).toBe(200);
    expect(response.body.data.totalTrends).toBe(0);
    expect(response.body.data.totalOpportunities).toBe(0);
  });
});

describe('GET /api/market-intelligence/trends', () => {
  it('returns trend distribution by status', async () => {
    await createTrend({ status: 'EMERGING' });
    await createTrend({ status: 'EMERGING' });
    await createTrend({ status: 'DECLINING' });

    const response = await api.get('/api/market-intelligence/trends');
    expect(response.status).toBe(200);
    const byStatus = Object.fromEntries(
      response.body.data.map((d: { status: string; count: number }) => [d.status, d.count]),
    );
    expect(byStatus.EMERGING).toBe(2);
    expect(byStatus.DECLINING).toBe(1);
  });
});

describe('GET /api/market-intelligence/opportunities', () => {
  it('returns opportunity score distribution buckets', async () => {
    await createOpportunity({ score: 30 });
    await createOpportunity({ score: 50 });
    await createOpportunity({ score: 80 });

    const response = await api.get('/api/market-intelligence/opportunities');
    const buckets = Object.fromEntries(
      response.body.data.map((d: { range: string; count: number }) => [d.range, d.count]),
    );
    expect(buckets['0-39']).toBe(1);
    expect(buckets['40-69']).toBe(1);
    expect(buckets['70-100']).toBe(1);
  });
});

describe('GET /api/market-intelligence/activity', () => {
  it('returns recent trends and opportunities as activity feed', async () => {
    const trend = await createTrend({ status: 'GROWING' });
    const opportunity = await createOpportunity();

    const response = await api.get('/api/market-intelligence/activity');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    const types = response.body.data.map((a: { type: string }) => a.type);
    expect(types).toContain('trend');
    expect(types).toContain('opportunity');
  });
});

describe('GET /api/market-intelligence/top-opportunities', () => {
  it('returns top opportunities by score', async () => {
    await createOpportunity({ score: 30, title: 'Low' });
    await createOpportunity({ score: 90, title: 'High' });
    await createOpportunity({ score: 50, title: 'Mid' });

    const response = await api.get('/api/market-intelligence/top-opportunities');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeLessThanOrEqual(8);
    const titles = response.body.data.map((o: { title: string }) => o.title);
    expect(titles).toContain('High');
    expect(titles[0]).toBe('High');
  });
});

describe('GET /api/market-intelligence/recent-trends', () => {
  it('returns recently updated trends', async () => {
    await createTrend({ status: 'GROWING' });
    await createTrend({ status: 'STABLE' });

    const response = await api.get('/api/market-intelligence/recent-trends');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeLessThanOrEqual(8);
  });
});
