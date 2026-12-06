import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

describe('GET /api/health', () => {
  it('reports a live database connection', async () => {
    const response = await api.get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'ok', database: 'connected' });
    expect(response.headers['x-request-id']).toBeTruthy();
  });
});

describe('GET /api/meta', () => {
  it('returns catalog counts derived from stored competitors', async () => {
    await createCompetitor(1, {
      industry: 'Fintech',
      services: ['Market Intelligence', 'API Access'],
      technologies: ['React', 'PostgreSQL'],
    });
    await createCompetitor(2, {
      industry: 'Fintech',
      services: ['Market Intelligence'],
      technologies: ['React'],
    });

    const response = await api.get('/api/meta');
    expect(response.status).toBe(200);

    const industries = response.body.data.industries as { name: string; count: number }[];
    const services = response.body.data.services as { name: string; count: number }[];
    const technologies = response.body.data.technologies as { name: string; count: number }[];

    expect(industries).toEqual([{ id: expect.any(String), name: 'Fintech', count: 2 }]);
    expect(services.find((item) => item.name === 'Market Intelligence')?.count).toBe(2);
    expect(services.find((item) => item.name === 'API Access')?.count).toBe(1);
    expect(technologies.find((item) => item.name === 'React')?.count).toBe(2);
  });
});

describe('GET /api/stats', () => {
  it('returns zeroed statistics when the database is empty', async () => {
    const response = await api.get('/api/stats');

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual({
      competitors: 0,
      industries: 0,
      services: 0,
      technologies: 0,
    });
    expect(response.body.data.byIndustry).toEqual([]);
    expect(response.body.data.topServices).toEqual([]);
    expect(response.body.data.recentCompetitors).toEqual([]);
  });

  it('derives every metric from the database', async () => {
    await createCompetitor(1, {
      name: 'AlphaSoft',
      website: 'https://alphasoft.com',
      industry: 'Fintech',
      services: ['Market Intelligence', 'API Access'],
      technologies: ['React', 'PostgreSQL'],
    });
    await createCompetitor(2, {
      name: 'BetaLabs',
      website: 'https://betalabs.com',
      industry: 'Fintech',
      services: ['Market Intelligence'],
      technologies: ['React'],
    });
    await createCompetitor(3, {
      name: 'GammaWorks',
      website: 'https://gammaworks.com',
      industry: 'Healthtech',
      services: ['Telehealth'],
      technologies: ['Python'],
    });

    const response = await api.get('/api/stats');
    const stats = response.body.data;

    expect(stats.totals).toEqual({
      competitors: 3,
      industries: 2,
      services: 3,
      technologies: 3,
    });
    expect(stats.byIndustry).toEqual([
      { id: expect.any(String), name: 'Fintech', count: 2 },
      { id: expect.any(String), name: 'Healthtech', count: 1 },
    ]);
    expect(stats.topServices[0]).toMatchObject({ name: 'Market Intelligence', count: 2 });
    expect(stats.recentCompetitors).toHaveLength(3);
    expect(stats.recentCompetitors[0]).toMatchObject({
      name: expect.any(String),
      website: expect.any(String),
      industry: { name: expect.any(String) },
      createdAt: expect.any(String),
    });

    await api.delete(`/api/competitors/${String(stats.recentCompetitors[0].id)}`);
    const afterDelete = await api.get('/api/stats');
    expect(afterDelete.body.data.totals.competitors).toBe(2);
  });
});

describe('API infrastructure', () => {
  it('returns a structured 404 for unknown API routes', async () => {
    const response = await api.get('/api/unknown');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(response.body.error.requestId).toBeTruthy();
  });

  it('allows the configured client origin and rejects others', async () => {
    const allowed = await api.get('/api/health').set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blocked = await api.get('/api/health').set('Origin', 'http://evil.example');
    expect(blocked.status).toBe(403);
    expect(blocked.body.error.code).toBe('CORS_NOT_ALLOWED');
  });

  it('sets baseline security headers and hides Express', async () => {
    const response = await api.get('/api/health');

    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.headers['x-powered-by']).toBeUndefined();
  });
});
