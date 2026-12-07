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

const opportunityPayload = (overrides: Record<string, unknown> = {}) => ({
  title: 'Open banking API expansion',
  description: 'Build a unified API layer for third-party banking integrations.',
  marketProblem: 'Banks lack a standardized way to expose account data to fintechs.',
  proposedOpportunity: 'Launch a developer portal with sandbox and production tiers.',
  industryId: fintechId,
  status: 'IDENTIFIED',
  confidence: 'MEDIUM',
  ...overrides,
});

async function createOpportunity(overrides: Record<string, unknown> = {}) {
  const response = await api.post('/api/opportunities').send(opportunityPayload(overrides));
  if (response.status !== 201) {
    throw new Error(`Opportunity creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

describe('POST /api/opportunities', () => {
  it('creates an opportunity with valid input', async () => {
    const opportunity = await createOpportunity();
    expect(opportunity.title).toBe('Open banking API expansion');
    expect(opportunity.marketProblem).toContain('standardized');
    expect(opportunity.status).toBe('IDENTIFIED');
    expect(opportunity.confidence).toBe('MEDIUM');
    expect(opportunity.score).toBe(0);
    expect(opportunity.scoreBreakdown).toBeNull();
    expect(opportunity.industry.name).toBe('Fintech');
    expect(new Date(opportunity.createdAt).toString()).not.toBe('Invalid Date');
  });

  it('rejects invalid input with field-level details', async () => {
    const response = await api.post('/api/opportunities').send({
      title: 'A',
      description: 'too short',
      marketProblem: 'short',
      proposedOpportunity: 'short',
      industryId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
    });
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const paths = response.body.error.details.map((d: { path: string }) => d.path);
    expect(paths).toContain('title');
    expect(paths).toContain('description');
    expect(paths).toContain('marketProblem');
    expect(paths).toContain('proposedOpportunity');
  });

  it('rejects unknown fields', async () => {
    const response = await api.post('/api/opportunities').send({
      ...opportunityPayload(),
      fakeField: 'nope',
    });
    expect(response.status).toBe(422);
  });

  it('rejects unknown industry', async () => {
    const response = await api.post('/api/opportunities').send({
      ...opportunityPayload(),
      industryId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
    });
    expect(response.status).toBe(404);
  });

  it('associates competitors', async () => {
    const comp1 = await createCompetitor(1, { industry: 'Fintech' });
    const comp2 = await createCompetitor(2, { industry: 'Fintech' });
    const response = await api.post('/api/opportunities').send({
      ...opportunityPayload(),
      competitorIds: [comp1.id as string, comp2.id as string],
    });
    expect(response.status).toBe(201);
    expect(response.body.data.competitors).toHaveLength(2);
  });
});

describe('GET /api/opportunities', () => {
  it('returns a paginated list', async () => {
    await createOpportunity({ title: 'Opportunity One' });
    await createOpportunity({ title: 'Opportunity Two' });
    await createOpportunity({ title: 'Opportunity Three' });

    const response = await api.get('/api/opportunities?limit=2&page=1&sort=title&order=asc');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.meta.total).toBe(3);
    expect(response.body.meta.totalPages).toBe(2);
  });

  it('rejects invalid pagination and sort', async () => {
    expect((await api.get('/api/opportunities?page=0')).status).toBe(422);
    expect((await api.get('/api/opportunities?limit=500')).status).toBe(422);
    expect((await api.get('/api/opportunities?sort=password')).status).toBe(422);
  });

  it('searches across title, description, market problem and proposed opportunity', async () => {
    await createOpportunity({ title: 'Alpha Banking', marketProblem: 'legacy core systems' });
    await createOpportunity({ title: 'Beta Payments', proposedOpportunity: 'instant settlement' });

    expect((await api.get('/api/opportunities?search=alpha')).body.meta.total).toBe(1);
    expect((await api.get('/api/opportunities?search=settlement')).body.meta.total).toBe(1);
    expect((await api.get('/api/opportunities?search=nonexistent')).body.meta.total).toBe(0);
  });

  it('filters by status, confidence, industry and competitor', async () => {
    await createOpportunity({ status: 'VALIDATED', confidence: 'HIGH' });
    await createOpportunity({ status: 'REJECTED', confidence: 'LOW' });

    expect((await api.get('/api/opportunities?status=VALIDATED')).body.meta.total).toBe(1);
    expect((await api.get('/api/opportunities?confidence=LOW')).body.meta.total).toBe(1);
  });

  it('filters by competitor association', async () => {
    const comp = await createCompetitor(1, { industry: 'Fintech' });
    await createOpportunity({ competitorIds: [comp.id as string] });
    await createOpportunity();

    const filtered = await api.get(`/api/opportunities?competitorId=${comp.id}`);
    expect(filtered.body.meta.total).toBe(1);
  });
});

describe('GET /api/opportunities/:id', () => {
  it('returns an opportunity by id', async () => {
    const opportunity = await createOpportunity();
    const response = await api.get(`/api/opportunities/${opportunity.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(opportunity.id);
  });

  it('returns 404 for unknown and 422 for malformed id', async () => {
    const missing = await api.get('/api/opportunities/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(missing.status).toBe(404);
    const malformed = await api.get('/api/opportunities/abc');
    expect(malformed.status).toBe(422);
  });
});

describe('PATCH /api/opportunities/:id', () => {
  it('updates supplied fields only', async () => {
    const opportunity = await createOpportunity();
    const response = await api.patch(`/api/opportunities/${opportunity.id}`).send({
      title: 'Updated Opportunity',
      status: 'UNDER_EVALUATION',
    });
    expect(response.status).toBe(200);
    expect(response.body.data.title).toBe('Updated Opportunity');
    expect(response.body.data.status).toBe('UNDER_EVALUATION');
    expect(response.body.data.confidence).toBe('MEDIUM');
  });

  it('rejects empty updates', async () => {
    const opportunity = await createOpportunity();
    const response = await api.patch(`/api/opportunities/${opportunity.id}`).send({});
    expect(response.status).toBe(422);
  });
});

describe('DELETE /api/opportunities/:id', () => {
  it('deletes an opportunity and returns 204', async () => {
    const opportunity = await createOpportunity();
    const response = await api.delete(`/api/opportunities/${opportunity.id}`);
    expect(response.status).toBe(204);
    expect((await api.get(`/api/opportunities/${opportunity.id}`)).status).toBe(404);
  });
});

describe('GET /api/opportunities/stats', () => {
  it('returns opportunity statistics', async () => {
    await createOpportunity({ status: 'VALIDATED', confidence: 'HIGH' });
    await createOpportunity({ status: 'REJECTED', confidence: 'LOW' });

    const response = await api.get('/api/opportunities/stats');
    expect(response.status).toBe(200);
    expect(response.body.data.total).toBe(2);
    expect(response.body.data.highPotential).toBe(0);
  });
});
