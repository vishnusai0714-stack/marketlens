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

async function createOpportunity(overrides: Record<string, unknown> = {}) {
  const response = await api.post('/api/opportunities').send({
    title: 'Open banking API expansion',
    description: 'Build a unified API layer for third-party banking integrations.',
    marketProblem: 'Banks lack a standardized way to expose account data to fintechs.',
    proposedOpportunity: 'Launch a developer portal with sandbox and production tiers.',
    industryId: fintechId,
    ...overrides,
  });
  if (response.status !== 201) {
    throw new Error(`Opportunity creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

describe('POST /api/opportunities/scoring/:id/score', () => {
  it('calculates and stores a deterministic score', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 8,
      competitiveIntensity: 4,
      marketGap: 7,
      growthPotential: 9,
      evidenceConfidence: 5,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.overallScore).toBe(66); // (8+4+7+9+5)*20 / 100 = 66
    expect(response.body.data.potential).toBe('MEDIUM');
    expect(response.body.data.breakdown.marketDemand).toBe(8);
    expect(response.body.data.breakdown.weights.marketGap).toBe(20);
    expect(response.body.data.breakdown.explanation).toContain('66/100');
    expect(response.body.data.opportunityId).toBe(opportunity.id);
  });

  it('scores evenly with equal weights', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 10,
      competitiveIntensity: 10,
      marketGap: 10,
      growthPotential: 10,
      evidenceConfidence: 10,
    });
    expect(response.body.data.overallScore).toBe(100);
    expect(response.body.data.potential).toBe('HIGH');
  });

  it('uses default weights and dimensions when omitted', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
    });
    expect(response.status).toBe(200);
    expect(response.body.data.breakdown.marketDemand).toBe(5);
    expect(response.body.data.breakdown.weights.marketDemand).toBe(20);
  });

  it('supports custom weights', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 10,
      competitiveIntensity: 1,
      marketGap: 1,
      growthPotential: 1,
      evidenceConfidence: 1,
      weights: { marketDemand: 50, competitiveIntensity: 30, marketGap: 10, growthPotential: 5, evidenceConfidence: 5 },
    });
    // (500 + 30 + 10 + 5 + 5) / 100 = 55
    expect(response.body.data.overallScore).toBe(55);
    expect(response.body.data.breakdown.weights.marketDemand).toBe(50);
  });

  it('rejects zero total weight', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      weights: { marketDemand: 0, competitiveIntensity: 0, marketGap: 0, growthPotential: 0, evidenceConfidence: 0 },
    });
    expect(response.status).toBe(422);
  });

  it('rejects dimensions outside 1-10', async () => {
    const opportunity = await createOpportunity();
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 11,
      competitiveIntensity: 5,
      marketGap: 5,
      growthPotential: 5,
      evidenceConfidence: 5,
    });
    expect(response.status).toBe(422);

    const negative = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 0,
      competitiveIntensity: 5,
      marketGap: 5,
      growthPotential: 5,
      evidenceConfidence: 5,
    });
    expect(negative.status).toBe(422);
  });

  it('rejects unknown opportunity and malformed id', async () => {
    const missing = await api.post('/api/opportunities/scoring/cmzzzzzzzzzzzzzzzzzzzzzzzzz/score').send({
      opportunityId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
    });
    expect(missing.status).toBe(404);
    const malformed = await api.post('/api/opportunities/scoring/abc/score').send({
      opportunityId: 'abc',
    });
    expect(malformed.status).toBe(422);
  });
});

describe('PATCH /api/opportunities/scoring/:id/inputs', () => {
  it('updates dimension inputs and recalculates', async () => {
    const opportunity = await createOpportunity();
    const created = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 8,
      competitiveIntensity: 4,
      marketGap: 7,
      growthPotential: 9,
      evidenceConfidence: 5,
    });
    const scoreId = created.body.data.id;

    const response = await api.patch(`/api/opportunities/scoring/${scoreId}/inputs`).send({
      marketDemand: 10,
      competitiveIntensity: 10,
    });

    expect(response.status).toBe(200);
    expect(response.body.data.breakdown.marketDemand).toBe(10);
    expect(response.body.data.breakdown.competitiveIntensity).toBe(10);
    expect(response.body.data.breakdown.evidenceConfidence).toBe(5);
    expect(response.body.data.overallScore).toBe(82); // (10+10+7+9+5)*20/100 = 82
    expect(response.body.data.potential).toBe('HIGH');
  });

  it('updates weights', async () => {
    const opportunity = await createOpportunity();
    const created = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 10,
      competitiveIntensity: 1,
      marketGap: 1,
      growthPotential: 1,
      evidenceConfidence: 1,
    });
    const scoreId = created.body.data.id;

    const response = await api.patch(`/api/opportunities/scoring/${scoreId}/inputs`).send({
      weights: { marketDemand: 100, competitiveIntensity: 0, marketGap: 0, growthPotential: 0, evidenceConfidence: 0 },
    });
    // (10*100 + 1*0 + 1*0 + 1*0 + 1*0) / 100 = 100
    expect(response.body.data.overallScore).toBe(100);
    expect(response.body.data.breakdown.weights.marketDemand).toBe(100);
  });

  it('rejects unknown score id', async () => {
    const response = await api.patch('/api/opportunities/scoring/cmzzzzzzzzzzzzzzzzzzzzzzzzz/inputs').send({
      marketDemand: 10,
    });
    expect(response.status).toBe(404);
  });

  it('rejects empty update', async () => {
    const opportunity = await createOpportunity();
    const created = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
    });
    const scoreId = created.body.data.id;
    const response = await api.patch(`/api/opportunities/scoring/${scoreId}/inputs`).send({});
    expect(response.status).toBe(422);
  });
});

describe('GET /api/opportunities/scoring/:id', () => {
  it('returns a stored score breakdown', async () => {
    const opportunity = await createOpportunity();
    const created = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 7,
      competitiveIntensity: 6,
      marketGap: 8,
      growthPotential: 7,
      evidenceConfidence: 6,
    });
    const scoreId = created.body.data.id;

    const response = await api.get(`/api/opportunities/scoring/${scoreId}`);
    expect(response.status).toBe(200);
    expect(response.body.data.overallScore).toBe(68); // (7+6+8+7+6)*20/100 = 68
    expect(response.body.data.breakdown.marketDemand).toBe(7);
  });

  it('resolves the latest score from an opportunity id', async () => {
    const opportunity = await createOpportunity();
    await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 4,
    });
    await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 9,
      evidenceConfidence: 9,
    });

    const response = await api.get(`/api/opportunities/scoring/${opportunity.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data.breakdown.marketDemand).toBe(9);
  });

  it('returns 404 for unknown score', async () => {
    const response = await api.get('/api/opportunities/scoring/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(response.status).toBe(404);
  });
});

describe('GET /api/opportunities/scoring/:id/history', () => {
  it('returns scoring history for an opportunity', async () => {
    const opportunity = await createOpportunity();
    await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 8,
      competitiveIntensity: 4,
      marketGap: 7,
      growthPotential: 9,
      evidenceConfidence: 5,
    });
    await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 6,
      competitiveIntensity: 5,
      marketGap: 6,
      growthPotential: 7,
      evidenceConfidence: 4,
    });

    const response = await api.get(`/api/opportunities/scoring/${opportunity.id}/history`);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    const scores = response.body.data.map((record: { overallScore: number }) => record.overallScore).sort((a: number, b: number) => b - a);
    expect(scores).toEqual([66, 56]);
  });

  it('returns empty history without scores', async () => {
    const opportunity = await createOpportunity();
    const response = await api.get(`/api/opportunities/scoring/${opportunity.id}/history`);
    expect(response.body.data).toEqual([]);
  });

  it('returns 404 for unknown opportunity', async () => {
    const response = await api.get('/api/opportunities/scoring/cmzzzzzzzzzzzzzzzzzzzzzzzzz/history');
    expect(response.status).toBe(404);
  });

  it('links competitor opportunities from association', async () => {
    const comp = await createCompetitor(1, { industry: 'Fintech' });
    const opportunity = await createOpportunity({ competitorIds: [comp.id as string] });
    const response = await api.post(`/api/opportunities/scoring/${opportunity.id}/score`).send({
      opportunityId: opportunity.id,
      marketDemand: 5,
      competitiveIntensity: 5,
      marketGap: 5,
      growthPotential: 5,
      evidenceConfidence: 5,
    });
    expect(response.status).toBe(200);
  });
});
