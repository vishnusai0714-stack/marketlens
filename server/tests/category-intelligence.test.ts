import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';
import { prisma } from '../src/lib/prisma.js';

beforeEach(resetDatabase);

beforeEach(async () => {
  await prisma.industry.create({
    data: {
      name: 'Fintech',
      nameKey: 'fintech',
      competitors: {
        create: [
          {
            name: 'Alpha Bank',
            nameKey: 'alpha-bank',
            website: 'https://alpha.example.com',
            location: 'London',
            description: 'A fintech competitor.',
            services: { create: [{ service: { connectOrCreate: { where: { nameKey: 'payments' }, create: { name: 'Payments', nameKey: 'payments' } } } }] },
            technologies: { create: [{ technology: { connectOrCreate: { where: { nameKey: 'react' }, create: { name: 'React', nameKey: 'react' } } } }] },
          },
          {
            name: 'Beta Finance',
            nameKey: 'beta-finance',
            website: 'https://beta.example.com',
            location: 'London',
            description: 'Another fintech competitor.',
            services: {
              create: [
                { service: { connectOrCreate: { where: { nameKey: 'payments' }, create: { name: 'Payments', nameKey: 'payments' } } } },
                { service: { connectOrCreate: { where: { nameKey: 'api-access' }, create: { name: 'API Access', nameKey: 'api-access' } } } },
              ],
            },
            technologies: {
              create: [
                { technology: { connectOrCreate: { where: { nameKey: 'react' }, create: { name: 'React', nameKey: 'react' } } } },
                { technology: { connectOrCreate: { where: { nameKey: 'postgresql' }, create: { name: 'PostgreSQL', nameKey: 'postgresql' } } } },
              ],
            },
          },
        ],
      },
    },
  });

  await prisma.industry.create({
    data: {
      name: 'Healthcare',
      nameKey: 'healthcare',
      competitors: {
        create: [
          {
            name: 'CarePlus',
            nameKey: 'care-plus',
            website: 'https://careplus.example.com',
            location: 'Manchester',
            description: 'A healthcare competitor.',
            services: { create: [{ service: { connectOrCreate: { where: { nameKey: 'records' }, create: { name: 'Records', nameKey: 'records' } } } }] },
            technologies: { create: [{ technology: { connectOrCreate: { where: { nameKey: 'react' }, create: { name: 'React', nameKey: 'react' } } } }] },
          },
        ],
      },
    },
  });
});

describe('GET /api/category-intelligence/industries', () => {
  it('returns industry summaries with top services and technologies', async () => {
    const response = await api.get('/api/category-intelligence/industries');
    expect(response.status).toBe(200);
    const industries = response.body.data as { industry: string; competitorCount: number; topServices: { name: string; count: number }[]; topTechnologies: { name: string; count: number }[] }[];
    expect(industries.map((i) => i.industry).sort()).toEqual(['Fintech', 'Healthcare']);
    const fintech = industries.find((i) => i.industry === 'Fintech')!;
    expect(fintech.competitorCount).toBe(2);
    expect(fintech.topServices.find((s) => s.name === 'Payments')?.count).toBe(2);
    expect(fintech.topTechnologies.find((t) => t.name === 'React')?.count).toBe(2);
  });
});

describe('GET /api/category-intelligence/distribution', () => {
  it('returns competitor count per industry', async () => {
    const response = await api.get('/api/category-intelligence/distribution');
    expect(response.status).toBe(200);
    const distribution = response.body.data as { industry: string; count: number }[];
    const fintech = distribution.find((d) => d.industry === 'Fintech')!;
    expect(fintech.count).toBe(2);
    expect(distribution.find((d) => d.industry === 'Healthcare')?.count).toBe(1);
  });
});

describe('GET /api/category-intelligence/services', () => {
  it('returns popular services ordered by usage', async () => {
    const response = await api.get('/api/category-intelligence/services');
    expect(response.status).toBe(200);
    const services = response.body.data as { name: string; count: number }[];
    const payments = services.find((s) => s.name === 'Payments')!;
    expect(payments.count).toBe(2);
  });
});

describe('GET /api/category-intelligence/technologies', () => {
  it('returns popular technologies ordered by usage', async () => {
    const response = await api.get('/api/category-intelligence/technologies');
    expect(response.status).toBe(200);
    const technologies = response.body.data as { name: string; count: number }[];
    const react = technologies.find((t) => t.name === 'React')!;
    expect(react.count).toBe(3);
  });
});

describe('GET /api/category-intelligence/gaps', () => {
  it('returns shared, unique and gap capabilities per industry', async () => {
    const response = await api.get('/api/category-intelligence/gaps');
    expect(response.status).toBe(200);
    const gaps = response.body.data as { industry: string; sharedCapabilities: string[]; uniqueCapabilities: { competitor: string; capabilities: string[] }[]; gapOpportunities: string[] }[];
    const fintech = gaps.find((g) => g.industry === 'Fintech')!;
    expect(fintech.sharedCapabilities).toContain('Payments');
    expect(fintech.sharedCapabilities).toContain('React');
    const beta = fintech.uniqueCapabilities.find((u) => u.competitor === 'Beta Finance')!;
    expect(beta.capabilities).toContain('API Access');
    expect(beta.capabilities).toContain('PostgreSQL');
    expect(fintech.gapOpportunities).toContain('API Access');
    expect(fintech.gapOpportunities).toContain('PostgreSQL');
  });

  it('skips industries with fewer than two competitors', async () => {
    const gaps = await api.get('/api/category-intelligence/gaps');
    expect((gaps.body.data as { industry: string }[]).find((g) => g.industry === 'Healthcare')).toBeUndefined();
  });
});

describe('GET /api/category-intelligence/summaries', () => {
  it('returns category research summaries', async () => {
    const response = await api.get('/api/category-intelligence/summaries');
    expect(response.status).toBe(200);
    const summaries = response.body.data as { industry: string; competitorCount: number; averageConfidence: number; verifiedRatio: number; recentActivityCount: number }[];
    const fintech = summaries.find((s) => s.industry === 'Fintech')!;
    expect(fintech.competitorCount).toBe(2);
  });
});
