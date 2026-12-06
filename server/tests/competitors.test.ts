import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api, competitorPayload, createCompetitor, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

describe('POST /api/competitors', () => {
  it('creates a competitor, normalises its website and deduplicates tags', async () => {
    const response = await api.post('/api/competitors').send({
      name: '  Helix Research  ',
      website: 'helixresearch.com/',
      industry: ' Market Research ',
      location: ' Paris, France ',
      description: ' A specialist research platform for B2B software teams. ',
      services: ['Market Intelligence', 'market intelligence', 'API Access'],
      technologies: ['React', 'react', 'PostgreSQL'],
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      name: 'Helix Research',
      website: 'https://helixresearch.com',
      location: 'Paris, France',
      description: 'A specialist research platform for B2B software teams.',
      industry: { name: 'Market Research' },
    });
    expect(response.body.data.services.map((item: { name: string }) => item.name)).toEqual([
      'API Access',
      'Market Intelligence',
    ]);
    expect(response.body.data.technologies.map((item: { name: string }) => item.name)).toEqual([
      'PostgreSQL',
      'React',
    ]);
    expect(response.body.data.id).toEqual(expect.any(String));
    expect(new Date(response.body.data.createdAt).toString()).not.toBe('Invalid Date');
  });

  it('canonicalises http URLs to https', async () => {
    const response = await api
      .post('/api/competitors')
      .send(competitorPayload(1, { website: 'http://acme-labs-1.com/about/' }));

    expect(response.status).toBe(201);
    expect(response.body.data.website).toBe('https://acme-labs-1.com/about');
  });

  it('rejects invalid input with field-level details', async () => {
    const response = await api.post('/api/competitors').send({
      ...competitorPayload(1),
      name: 'A',
      website: 'ftp://acme.com',
      description: 'too short',
    });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    const paths = response.body.error.details.map((detail: { path: string }) => detail.path);
    expect(paths).toContain('name');
    expect(paths).toContain('website');
    expect(paths).toContain('description');
  });

  it('rejects names without a domain and unknown fields', async () => {
    const badWebsite = await api
      .post('/api/competitors')
      .send(competitorPayload(1, { website: 'not-a-domain' }));
    expect(badWebsite.status).toBe(422);

    const extraField = await api
      .post('/api/competitors')
      .send({ ...competitorPayload(1), nickname: 'Ace' });
    expect(extraField.status).toBe(422);
    expect(extraField.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects malformed JSON bodies with a 400', async () => {
    const response = await api
      .post('/api/competitors')
      .set('Content-Type', 'application/json')
      .send('{"name": ');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });

  it('rejects a duplicate name regardless of casing', async () => {
    await createCompetitor(1, { name: 'Acme Labs' });

    const response = await api
      .post('/api/competitors')
      .send(competitorPayload(2, { name: 'ACME LABS', website: 'https://other.example.com' }));

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('CONFLICT');
    expect(response.body.error.details[0].path).toBe('name');
  });

  it('rejects a duplicate website even when written differently', async () => {
    await createCompetitor(1);

    const response = await api.post('/api/competitors').send(
      competitorPayload(2, {
        name: 'Different Company',
        website: 'http://acme-labs-1.com/',
      }),
    );

    expect(response.status).toBe(409);
    expect(response.body.error.details[0].path).toBe('website');
  });
});

describe('GET /api/competitors', () => {
  it('returns a paginated list with metadata', async () => {
    await createCompetitor(1);
    await createCompetitor(2);
    await createCompetitor(3);

    const response = await api.get('/api/competitors?limit=2&page=1&sort=name&order=asc');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].name).toBe('Acme Labs 1');
    expect(response.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const secondPage = await api.get('/api/competitors?limit=2&page=2&sort=name&order=asc');
    expect(secondPage.body.data).toHaveLength(1);
    expect(secondPage.body.meta.hasPreviousPage).toBe(true);
    expect(secondPage.body.meta.hasNextPage).toBe(false);
  });

  it('rejects invalid pagination and sort parameters', async () => {
    expect((await api.get('/api/competitors?page=0')).status).toBe(422);
    expect((await api.get('/api/competitors?limit=500')).status).toBe(422);
    expect((await api.get('/api/competitors?sort=password')).status).toBe(422);
  });

  it('searches across company, industry, service and technology', async () => {
    await createCompetitor(1, {
      name: 'AlphaSoft',
      website: 'https://alphasoft.com',
      industry: 'Fintech',
      services: ['Payments', 'Fraud Detection'],
      technologies: ['Go', 'AWS'],
    });
    await createCompetitor(2, {
      name: 'BetaLabs',
      website: 'https://betalabs.com',
      industry: 'Healthtech',
      services: ['Telehealth'],
      technologies: ['React'],
    });
    await createCompetitor(3, {
      name: 'GammaWorks',
      website: 'https://gammaworks.com',
      industry: 'Fintech',
      services: ['Payments'],
      technologies: ['AWS', 'React'],
    });

    const byName = await api.get('/api/competitors?search=alph');
    expect(byName.body.data.map((item: { name: string }) => item.name)).toEqual(['AlphaSoft']);

    const byIndustry = await api.get('/api/competitors?search=FINTECH');
    expect(byIndustry.body.meta.total).toBe(2);

    const byService = await api.get('/api/competitors?search=payments');
    expect(byService.body.meta.total).toBe(2);

    const byTechnology = await api.get('/api/competitors?search=react');
    expect(byTechnology.body.meta.total).toBe(2);

    const noResults = await api.get('/api/competitors?search=does-not-exist');
    expect(noResults.body.data).toEqual([]);
    expect(noResults.body.meta.total).toBe(0);
  });

  it('filters by industry, service and technology, including combined filters', async () => {
    await createCompetitor(1, {
      name: 'AlphaSoft',
      website: 'https://alphasoft.com',
      industry: 'Fintech',
      services: ['Payments', 'Fraud Detection'],
      technologies: ['Go', 'AWS'],
    });
    await createCompetitor(2, {
      name: 'BetaLabs',
      website: 'https://betalabs.com',
      industry: 'Healthtech',
      services: ['Telehealth'],
      technologies: ['React'],
    });
    await createCompetitor(3, {
      name: 'GammaWorks',
      website: 'https://gammaworks.com',
      industry: 'Fintech',
      services: ['Payments'],
      technologies: ['AWS', 'React'],
    });

    expect((await api.get('/api/competitors?industry=fintech')).body.meta.total).toBe(2);
    expect((await api.get('/api/competitors?service=Payments')).body.meta.total).toBe(2);
    expect((await api.get('/api/competitors?technology=AWS')).body.meta.total).toBe(2);
    expect(
      (await api.get('/api/competitors?industry=Fintech&technology=React')).body.data.map(
        (item: { name: string }) => item.name,
      ),
    ).toEqual(['GammaWorks']);
    expect(
      (await api.get('/api/competitors?service=Payments&technology=React')).body.meta.total,
    ).toBe(1);
    expect(
      (await api.get('/api/competitors?search=alpha&industry=Healthtech')).body.meta.total,
    ).toBe(0);
    expect((await api.get('/api/competitors?industry=%20Fintech%20')).body.meta.total).toBe(2);
  });
});

describe('GET /api/competitors/:id', () => {
  it('returns a competitor by id', async () => {
    const created = await createCompetitor(1);
    const response = await api.get(`/api/competitors/${String(created.id)}`);

    expect(response.status).toBe(200);
    expect(response.body.data.id).toBe(created.id);
    expect(response.body.data.services).toHaveLength(2);
  });

  it('returns 404 for an unknown id and 422 for a malformed id', async () => {
    const missing = await api.get('/api/competitors/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const malformed = await api.get('/api/competitors/abc');
    expect(malformed.status).toBe(422);
  });
});

describe('PATCH /api/competitors/:id', () => {
  it('updates only the supplied fields and preserves relationships', async () => {
    const created = await createCompetitor(1);
    const response = await api
      .patch(`/api/competitors/${String(created.id)}`)
      .send({ name: 'Acme Intelligence' });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('Acme Intelligence');
    expect(response.body.data.website).toBe(created.website);
    expect(response.body.data.services).toHaveLength(2);
    expect(response.body.data.technologies).toHaveLength(2);
  });

  it('moves a competitor to a new industry and replaces tags', async () => {
    const created = await createCompetitor(1);
    const response = await api.patch(`/api/competitors/${String(created.id)}`).send({
      industry: 'Healthtech',
      services: [],
      technologies: ['Vue'],
      website: 'https://acme-new-domain.com',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.industry.name).toBe('Healthtech');
    expect(response.body.data.services).toEqual([]);
    expect(response.body.data.technologies.map((item: { name: string }) => item.name)).toEqual([
      'Vue',
    ]);
    expect(response.body.data.website).toBe('https://acme-new-domain.com');

    const meta = await api.get('/api/meta');
    const industries = meta.body.data.industries.map((item: { name: string }) => item.name);
    const services = meta.body.data.services.map((item: { name: string }) => item.name);
    const technologies = meta.body.data.technologies.map((item: { name: string }) => item.name);
    expect(industries).toContain('Healthtech');
    expect(industries).not.toContain('Fintech');
    expect(services).not.toContain('Market Intelligence');
    expect(services).not.toContain('API Access');
    expect(technologies).not.toContain('React');
    expect(technologies).not.toContain('PostgreSQL');
    expect(technologies).toContain('Vue');
  });

  it('allows a competitor to change the casing of its own name', async () => {
    const created = await createCompetitor(1, { name: 'Acme Labs' });
    const response = await api
      .patch(`/api/competitors/${String(created.id)}`)
      .send({ name: 'ACME LABS' });

    expect(response.status).toBe(200);
    expect(response.body.data.name).toBe('ACME LABS');
  });

  it('rejects conflicting names and websites', async () => {
    const first = await createCompetitor(1);
    const second = await createCompetitor(2);

    const nameConflict = await api
      .patch(`/api/competitors/${String(second.id)}`)
      .send({ name: String(first.name) });
    expect(nameConflict.status).toBe(409);
    expect(nameConflict.body.error.details[0].path).toBe('name');

    const websiteConflict = await api
      .patch(`/api/competitors/${String(second.id)}`)
      .send({ website: String(first.website) });
    expect(websiteConflict.status).toBe(409);
    expect(websiteConflict.body.error.details[0].path).toBe('website');
  });

  it('rejects empty updates and unknown ids', async () => {
    const created = await createCompetitor(1);

    const empty = await api.patch(`/api/competitors/${String(created.id)}`).send({});
    expect(empty.status).toBe(422);

    const missing = await api
      .patch('/api/competitors/cmzzzzzzzzzzzzzzzzzzzzzzzzz')
      .send({ name: 'Ghost' });
    expect(missing.status).toBe(404);
  });
});

describe('DELETE /api/competitors/:id', () => {
  it('deletes a competitor and returns 204', async () => {
    const created = await createCompetitor(1);
    const response = await api.delete(`/api/competitors/${String(created.id)}`);

    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const missing = await api.get(`/api/competitors/${String(created.id)}`);
    expect(missing.status).toBe(404);

    const secondDelete = await api.delete(`/api/competitors/${String(created.id)}`);
    expect(secondDelete.status).toBe(404);
  });

  it('removes orphaned tags but keeps tags still used elsewhere', async () => {
    const first = await createCompetitor(1, {
      services: ['Market Intelligence', 'Fraud Detection'],
      technologies: ['React', 'Rust'],
    });
    await createCompetitor(2, {
      services: ['Market Intelligence'],
      technologies: ['React'],
    });

    await api.delete(`/api/competitors/${String(first.id)}`);

    const meta = await api.get('/api/meta');
    const industries = meta.body.data.industries as { name: string; count: number }[];
    const services = meta.body.data.services as { name: string; count: number }[];
    const technologies = meta.body.data.technologies as { name: string; count: number }[];

    expect(services.find((service) => service.name === 'Market Intelligence')?.count).toBe(1);
    expect(services.find((service) => service.name === 'Fraud Detection')).toBeUndefined();
    expect(technologies.find((technology) => technology.name === 'Rust')).toBeUndefined();
    expect(technologies.find((technology) => technology.name === 'React')?.count).toBe(1);
    expect(industries.find((industry) => industry.name === 'Fintech')?.count).toBe(1);
  });

  it('removes an industry once its last competitor is deleted', async () => {
    const created = await createCompetitor(1, { industry: 'Market Research' });

    await api.delete(`/api/competitors/${String(created.id)}`);

    const meta = await api.get('/api/meta');
    const industries = meta.body.data.industries as { name: string }[];
    expect(industries.find((industry) => industry.name === 'Market Research')).toBeUndefined();
  });
});

describe('POST /api/competitors/extract', () => {
  const sampleHtml = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <title>Acme Labs | AI-Powered Market Intelligence</title>
      <meta name="description" content="Acme Labs provides cutting-edge market intelligence for B2B teams." />
      <meta name="keywords" content="market intelligence, competitive analysis, API, SaaS" />
      <meta property="og:title" content="Acme Labs" />
      <meta property="og:description" content="The leading platform for market intelligence." />
      <meta property="og:site_name" content="Acme Labs" />
      <script type="application/ld+json">
      {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "Acme Labs Inc.",
        "url": "https://acme-labs.com",
        "description": "Acme Labs provides cutting-edge market intelligence for B2B teams.",
        "location": "San Francisco, CA",
        "areaServed": "Global"
      }
      </script>
      <script src="https://cdn.tailwindcss.com"></script>
      <script src="/_next/static/chunks/main.js"></script>
    </head>
    <body>Content</body>
    </html>
  `;

  it('extracts metadata from a valid URL with full HTML', async () => {
    // Mock global fetch
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html; charset=utf-8' },
      text: () => Promise.resolve(sampleHtml),
    });

    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'https://acme-labs.com' });

    global.fetch = originalFetch;

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      name: 'Acme Labs Inc.',
      website: 'https://acme-labs.com',
      location: 'San Francisco, CA',
      description: 'Acme Labs provides cutting-edge market intelligence for B2B teams.',
      industry: null,
    });
    expect(response.body.data.services).toEqual(
      expect.arrayContaining(['market intelligence', 'competitive analysis', 'API', 'SaaS']),
    );
    expect(response.body.data.technologies).toEqual(
      expect.arrayContaining(['Tailwind CSS', 'Next.js']),
    );
    expect(response.body.data.raw.jsonLd).toHaveLength(1);
    expect(response.body.data.raw.htmlLang).toBe('en');
  });

  it('rejects invalid URL format', async () => {
    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'not-a-valid-url' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details[0].path).toBe('url');
  });

  it('rejects missing URL', async () => {
    const response = await api.post('/api/competitors/extract').send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('handles non-HTML responses', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'application/json' },
      text: () => Promise.resolve('{"data": "test"}'),
    });

    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'https://api.example.com/data' });

    global.fetch = originalFetch;

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
    expect(response.body.error.message).toContain('HTML');
  });

  it('handles fetch errors gracefully', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      statusText: 'Not Found',
      headers: { get: () => 'text/html' },
      text: () => Promise.resolve('<html><body>Not Found</body></html>'),
    });

    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'https://example.com/notfound' });

    global.fetch = originalFetch;

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
    expect(response.body.error.message).toContain('404');
  });

  it('handles timeout', async () => {
    const originalFetch = global.fetch;
    global.fetch = vi.fn().mockImplementation(() =>
      new Promise((_, reject) => setTimeout(() => reject(new DOMException('Aborted', 'AbortError')), 50)),
    );

    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'https://slow.example.com' });

    global.fetch = originalFetch;

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
    expect(response.body.error.message).toContain('timed out');
  });

  it('handles oversized content', async () => {
    const originalFetch = global.fetch;
    const largeHtml = '<html><body>' + 'x'.repeat(2_000_000) + '</body></html>';
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      headers: { get: () => 'text/html' },
      text: () => Promise.resolve(largeHtml),
    });

    const response = await api
      .post('/api/competitors/extract')
      .send({ url: 'https://large.example.com' });

    global.fetch = originalFetch;

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
    expect(response.body.error.message).toContain('exceeds maximum size');
  });
});
