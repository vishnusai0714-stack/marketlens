import request from 'supertest';
import { app } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

export const api = request(app);

export const TABLES = [
  'competitor_services',
  'competitor_technologies',
  'competitors',
  'services',
  'technologies',
  'industries',
].join(', ');

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES} RESTART IDENTITY CASCADE`);
}

export interface CompetitorPayload {
  name: string;
  website: string;
  industry: string;
  location: string;
  description: string;
  services: string[];
  technologies: string[];
}

export function competitorPayload(
  index = 1,
  overrides: Partial<CompetitorPayload> = {},
): CompetitorPayload {
  return {
    name: `Acme Labs ${index}`,
    website: `https://acme-labs-${index}.com`,
    industry: 'Fintech',
    location: 'London, United Kingdom',
    description:
      'A market intelligence platform helping finance teams benchmark competitors and track demand.',
    services: ['Market Intelligence', 'API Access'],
    technologies: ['React', 'PostgreSQL'],
    ...overrides,
  };
}

export async function createCompetitor(
  index = 1,
  overrides: Partial<CompetitorPayload> = {},
): Promise<Record<string, unknown>> {
  const response = await api
    .post('/api/competitors')
    .send(competitorPayload(index, overrides));

  if (response.status !== 201) {
    throw new Error(`Fixture creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }

  return response.body.data as Record<string, unknown>;
}
