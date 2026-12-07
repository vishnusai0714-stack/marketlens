import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';
import { prisma } from '../src/lib/prisma.js';

beforeEach(resetDatabase);

let fintechId: string;
let trendId: string;

beforeEach(async () => {
  fintechId = (await prisma.industry.upsert({
    where: { nameKey: 'fintech' },
    update: {},
    create: { name: 'Fintech', nameKey: 'fintech' },
  })).id;

  const trend = await api.post('/api/market-trends').send({
    title: 'AI-driven pricing models',
    description: 'Dynamic pricing systems using real-time market signals.',
    industryId: fintechId,
    category: 'Pricing',
  });
  trendId = trend.body.data.id;
});

describe('POST /api/trend-observations', () => {
  it('creates a trend observation and updates the trend status', async () => {
    const response = await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-15T09:00:00Z',
      status: 'GROWING',
      confidence: 'HIGH',
      notes: 'Strong momentum in Q1.',
      evidenceUrl: 'https://example.com/evidence',
      evidenceTitle: 'Q1 Evidence',
    });
    expect(response.status).toBe(201);
    expect(response.body.data.trendId).toBe(trendId);
    expect(response.body.data.status).toBe('GROWING');
    expect(response.body.data.confidence).toBe('HIGH');
    expect(new Date(response.body.data.observedAt).toString()).not.toBe('Invalid Date');
  });

  it('defaults observedAt to now when omitted', async () => {
    const response = await api.post('/api/trend-observations').send({
      trendId,
      status: 'STABLE',
    });
    expect(response.status).toBe(201);
    expect(response.body.data.observedAt).toBeDefined();
  });

  it('rejects invalid trendId and unknown trend', async () => {
    const badId = await api.post('/api/trend-observations').send({
      trendId: 'abc',
      status: 'GROWING',
    });
    expect(badId.status).toBe(422);

    const unknown = await api.post('/api/trend-observations').send({
      trendId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz',
      status: 'GROWING',
    });
    expect(unknown.status).toBe(404);
  });

  it('rejects unknown fields', async () => {
    const response = await api.post('/api/trend-observations').send({
      trendId,
      status: 'GROWING',
      fakeField: 'nope',
    });
    expect(response.status).toBe(422);
  });
});

describe('GET /api/trend-observations', () => {
  beforeEach(async () => {
    await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-15T09:00:00Z',
      status: 'GROWING',
      confidence: 'HIGH',
    });
    await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-16T09:00:00Z',
      status: 'DECLINING',
      confidence: 'LOW',
    });
  });

  it('returns a paginated list', async () => {
    const response = await api.get('/api/trend-observations?limit=1&page=1');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.meta.total).toBe(2);
    expect(response.body.meta.totalPages).toBe(2);
  });

  it('filters by trendId, status and confidence', async () => {
    expect((await api.get('/api/trend-observations?status=GROWING')).body.meta.total).toBe(1);
    expect((await api.get('/api/trend-observations?confidence=LOW')).body.meta.total).toBe(1);
    expect((await api.get(`/api/trend-observations?trendId=${trendId}`)).body.meta.total).toBe(2);
    expect((await api.get('/api/trend-observations?trendId=cmzzzzzzzzzzzzzzzzzzzzzzzzz')).body.meta.total).toBe(0);
  });
});

describe('GET /api/trend-observations/:id', () => {
  it('returns an observation by id', async () => {
    const created = await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-15T09:00:00Z',
      status: 'GROWING',
    });
    const response = await api.get(`/api/trend-observations/${created.body.data.id}`);
    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(created.body.data.id);
  });

  it('returns 404 for unknown and 422 for malformed id', async () => {
    const missing = await api.get('/api/trend-observations/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(missing.status).toBe(404);
    const malformed = await api.get('/api/trend-observations/abc');
    expect(malformed.status).toBe(422);
  });
});

describe('PATCH /api/trend-observations/:id', () => {
  it('updates supplied fields only', async () => {
    const created = await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-15T09:00:00Z',
      status: 'GROWING',
      notes: 'Original notes.',
    });
    const response = await api.patch(`/api/trend-observations/${created.body.data.id}`).send({
      status: 'STABLE',
      confidence: 'LOW',
    });
    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('STABLE');
    expect(response.body.data.confidence).toBe('LOW');
    expect(response.body.data.notes).toBe('Original notes.');
  });

  it('rejects empty updates', async () => {
    const created = await api.post('/api/trend-observations').send({
      trendId,
      status: 'GROWING',
    });
    const response = await api.patch(`/api/trend-observations/${created.body.data.id}`).send({});
    expect(response.status).toBe(422);
  });
});

describe('DELETE /api/trend-observations/:id', () => {
  it('deletes an observation and returns 204', async () => {
    const created = await api.post('/api/trend-observations').send({
      trendId,
      status: 'GROWING',
    });
    const response = await api.delete(`/api/trend-observations/${created.body.data.id}`);
    expect(response.status).toBe(204);
    expect((await api.get(`/api/trend-observations/${created.body.data.id}`)).status).toBe(404);
  });
});

describe('GET /api/trend-observations/trend/:id/history', () => {
  beforeEach(async () => {
    await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-15T09:00:00Z',
      status: 'GROWING',
    });
    await api.post('/api/trend-observations').send({
      trendId,
      observedAt: '2026-01-16T09:00:00Z',
      status: 'DECLINING',
    });
  });

  it('returns history ordered ascending', async () => {
    const response = await api.get(`/api/trend-observations/trend/${trendId}/history`);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].status).toBe('GROWING');
    expect(response.body.data[1].status).toBe('DECLINING');
    expect(response.body.data[0].observedAt).toBe('2026-01-15T09:00:00.000Z');
  });

  it('returns 404 for unknown trend', async () => {
    const response = await api.get('/api/trend-observations/trend/cmzzzzzzzzzzzzzzzzzzzzzzzzz/history');
    expect(response.status).toBe(404);
  });
});
