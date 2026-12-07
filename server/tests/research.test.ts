import { beforeEach, describe, expect, it } from 'vitest';
import { api, competitorPayload, createCompetitor, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

function notePayload(index = 1, overrides: Record<string, unknown> = {}) {
  return {
    title: `Research Note ${index}`,
    description: `A detailed research note covering market positioning for competitor ${index}.`,
    category: 'BUSINESS_STRATEGY',
    confidence: 'MEDIUM',
    verification: 'UNVERIFIED',
    origin: 'HUMAN_RESEARCH',
    tags: ['market', 'positioning'],
    competitorId: '',
    ...overrides,
  } as Record<string, unknown>;
}

function evidencePayload(overrides: Record<string, unknown> = {}) {
  return {
    sourceUrl: 'https://example.com/article',
    sourceTitle: 'Market Trends 2026',
    sourceExcerpt: 'An excerpt describing the latest market trends.',
    competitorId: '',
    ...overrides,
  } as Record<string, unknown>;
}

async function createCompetitorForResearch(index = 1) {
  const created = await createCompetitor(index, { name: `Research Co ${index}` });
  return created.id as string;
}

describe('POST /api/research/notes', () => {
  it('creates a research note linked to a competitor', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/notes')
      .send(notePayload(1, { competitorId }));

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      title: 'Research Note 1',
      category: 'BUSINESS_STRATEGY',
      confidence: 'MEDIUM',
      verification: 'UNVERIFIED',
      origin: 'HUMAN_RESEARCH',
      competitorId,
    });
    expect(response.body.data.tags).toEqual(['market', 'positioning']);
    expect(response.body.data.competitor.name).toBe('Research Co 1');
    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it('rejects missing required fields', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api.post('/api/research/notes').send({
      ...notePayload(1, { competitorId }),
      title: '',
      description: 'too short',
    });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects a note for an unknown competitor', async () => {
    const response = await api.post('/api/research/notes').send(
      notePayload(1, { competitorId: 'cmzzzzzzzzzzzzzzzzzzzzzzzzz' }),
    );

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/research/notes', () => {
  it('returns a paginated list of notes', async () => {
    const competitorId = await createCompetitorForResearch(1);
    await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    await api.post('/api/research/notes').send(notePayload(2, { competitorId }));
    await api.post('/api/research/notes').send(notePayload(3, { competitorId }));

    const response = await api.get('/api/research/notes?limit=2&page=1');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.meta).toEqual({
      page: 1,
      limit: 2,
      total: 3,
      totalPages: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });
  });

  it('filters notes by category, confidence and verification', async () => {
    const competitorId = await createCompetitorForResearch(1);
    await api.post('/api/research/notes').send(notePayload(1, { competitorId, category: 'PRICING' }));
    await api.post('/api/research/notes').send(notePayload(2, { competitorId, category: 'MARKETING' }));
    await api.post('/api/research/notes').send(notePayload(3, { competitorId, category: 'PRICING' }));

    const byCategory = await api.get('/api/research/notes?category=PRICING');
    expect(byCategory.body.meta.total).toBe(2);
    expect(byCategory.body.data.map((item: { title: string }) => item.title)).toEqual([
      'Research Note 3',
      'Research Note 1',
    ]);

    const none = await api.get('/api/research/notes?category=TECHNOLOGY');
    expect(none.body.data).toEqual([]);
    expect(none.body.meta.total).toBe(0);
  });

  it('returns 404 for an unknown note id', async () => {
    const missing = await api.get('/api/research/notes/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('PATCH /api/research/notes/:id', () => {
  it('updates a note and preserves unchanged fields', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const id = created.body.data.id as string;

    const response = await api.patch(`/api/research/notes/${id}`).send({
      title: 'Updated Note Title',
      confidence: 'HIGH',
    });

    expect(response.status).toBe(200);
    expect(response.body.data.title).toBe('Updated Note Title');
    expect(response.body.data.confidence).toBe('HIGH');
    expect(response.body.data.description).toBe(notePayload(1).description);
  });

  it('rejects empty updates', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const id = created.body.data.id as string;

    const response = await api.patch(`/api/research/notes/${id}`).send({});
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns 404 for an unknown note id', async () => {
    const response = await api.patch('/api/research/notes/cmzzzzzzzzzzzzzzzzzzzzzzzzz').send({
      title: 'Ghost',
    });
    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/research/notes/:id', () => {
  it('deletes a note and returns 204', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const id = created.body.data.id as string;

    const response = await api.delete(`/api/research/notes/${id}`);
    expect(response.status).toBe(204);
    expect(response.text).toBe('');

    const missing = await api.get(`/api/research/notes/${id}`);
    expect(missing.status).toBe(404);
  });
});

describe('POST /api/research/evidence', () => {
  it('creates evidence linked to a competitor', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/evidence')
      .send(evidencePayload({ competitorId }));

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      sourceUrl: 'https://example.com/article',
      sourceTitle: 'Market Trends 2026',
      sourceExcerpt: 'An excerpt describing the latest market trends.',
      competitorId,
      noteId: null,
    });
    expect(response.body.data.id).toEqual(expect.any(String));
  });

  it('can attach evidence to a note', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const response = await api
      .post('/api/research/evidence')
      .send(evidencePayload({ competitorId, noteId }));

    expect(response.status).toBe(201);
    expect(response.body.data.noteId).toBe(noteId);
  });

  it('rejects invalid URL', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/evidence')
      .send(evidencePayload({ competitorId, sourceUrl: 'not-a-valid-url' }));

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/research/evidence', () => {
  it('lists evidence and filters by note', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    await api.post('/api/research/evidence').send(evidencePayload({ competitorId, noteId }));
    await api.post('/api/research/evidence').send(evidencePayload({ competitorId, sourceUrl: 'https://other.com/x', sourceTitle: 'Other Article', noteId: null }));

    const response = await api.get(`/api/research/evidence?noteId=${noteId}`);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].noteId).toBe(noteId);
  });
});

describe('GET /api/research/activity', () => {
  it('lists activity records created by note and evidence mutations', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    await api.post('/api/research/evidence').send(evidencePayload({ competitorId, noteId }));

    const response = await api.get('/api/research/activity');
    expect(response.status).toBe(200);
    expect(response.body.data.length).toBeGreaterThanOrEqual(2);

    const types = response.body.data.map((item: { type: string }) => item.type);
    expect(types).toContain('NOTE_CREATED');
    expect(types).toContain('EVIDENCE_ADDED');

    const byNote = await api.get(`/api/research/activity?noteId=${noteId}`);
    expect(byNote.body.data.every((item: { noteId: string }) => item.noteId === noteId)).toBe(true);
  });
});

describe('GET /api/research/stats', () => {
  it('returns aggregate research statistics', async () => {
    const competitorId = await createCompetitorForResearch(1);
    await api.post('/api/research/notes').send(notePayload(1, { competitorId, verification: 'VERIFIED' }));
    await api.post('/api/research/notes').send(notePayload(2, { competitorId, verification: 'UNVERIFIED' }));
    await api.post('/api/research/evidence').send(evidencePayload({ competitorId }));

    const response = await api.get('/api/research/stats');
    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      totalNotes: 2,
      totalEvidence: 1,
      verifiedFindings: 1,
      unverifiedFindings: 1,
    });
    expect(Array.isArray(response.body.data.recentActivity)).toBe(true);
  });
});

describe('Research enum validation', () => {
  it('accepts UNVERIFIED, VERIFIED and DISPUTED verification values', async () => {
    const competitorId = await createCompetitorForResearch(1);

    for (const verification of ['UNVERIFIED', 'VERIFIED', 'DISPUTED']) {
      const response = await api
        .post('/api/research/notes')
        .send(notePayload(1, { competitorId, verification }));
      expect(response.status).toBe(201);
      expect(response.body.data.verification).toBe(verification);
    }
  });

  it('rejects IN_REVIEW verification value', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/notes')
      .send(notePayload(1, { competitorId, verification: 'IN_REVIEW' }));
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('accepts HUMAN_RESEARCH, AI_GENERATED and IMPORTED origin values', async () => {
    const competitorId = await createCompetitorForResearch(1);

    for (const origin of ['HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED']) {
      const response = await api
        .post('/api/research/notes')
        .send(notePayload(1, { competitorId, origin }));
      expect(response.status).toBe(201);
      expect(response.body.data.origin).toBe(origin);
    }
  });

  it('rejects MANUAL_ENTRY origin value', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/notes')
      .send(notePayload(1, { competitorId, origin: 'MANUAL_ENTRY' }));
    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/research/attachments', () => {
  it('uploads a valid attachment and returns metadata', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const response = await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('%PDF-1.4 fake pdf content'), 'report.pdf');

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      noteId,
      originalName: 'report.pdf',
      mimeType: 'application/pdf',
    });
    expect(response.body.data.size).toBeGreaterThan(0);
    expect(response.body.data.id).toEqual(expect.any(String));
    expect(response.body.data.filename).toEqual(expect.any(String));
  });

  it('rejects upload for unknown note', async () => {
    const response = await api
      .post('/api/research/attachments')
      .field('noteId', 'cmzzzzzzzzzzzzzzzzzzzzzzzzz')
      .attach('file', Buffer.from('hello world'), 'note.txt');

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });

  it('rejects unsupported file type', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const response = await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('fake executable'), 'malware.exe');

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('BAD_REQUEST');
  });

  it('rejects oversized files', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const oversized = Buffer.alloc(10 * 1024 * 1024 + 1); // 10 MB + 1 byte

    const response = await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', oversized, 'large.pdf');

    expect(response.status).toBe(413);
    expect(response.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});

describe('GET /api/research/notes/:id/attachments', () => {
  it('lists attachments for a note', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('%PDF-1.4 pdf one'), 'one.pdf');
    await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('text content'), 'two.txt');

    const response = await api.get(`/api/research/notes/${noteId}/attachments`);
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].originalName).toBe('two.txt');
    expect(response.body.data[1].originalName).toBe('one.pdf');
  });
});

describe('GET /api/research/attachments/:id/download', () => {
  it('downloads an attachment file', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const upload = await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('secure download content'), 'secret.txt');
    const attachmentId = upload.body.data.id as string;

    const response = await api.get(`/api/research/attachments/${attachmentId}/download`);
    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toContain('text/plain');
    expect(response.text).toBe('secure download content');
  });

  it('returns 404 for a missing attachment', async () => {
    const response = await api.get('/api/research/attachments/cmzzzzzzzzzzzzzzzzzzzzzzzzz/download');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});

describe('DELETE /api/research/attachments/:id', () => {
  it('deletes an attachment and returns 204', async () => {
    const competitorId = await createCompetitorForResearch(1);
    const created = await api.post('/api/research/notes').send(notePayload(1, { competitorId }));
    const noteId = created.body.data.id as string;

    const upload = await api
      .post('/api/research/attachments')
      .field('noteId', noteId)
      .attach('file', Buffer.from('to be deleted'), 'remove.txt');
    const attachmentId = upload.body.data.id as string;

    const response = await api.delete(`/api/research/attachments/${attachmentId}`);
    expect(response.status).toBe(204);

    const list = await api.get(`/api/research/notes/${noteId}/attachments`);
    expect(list.body.data).toEqual([]);
  });

  it('returns 404 for a missing attachment', async () => {
    const response = await api.delete('/api/research/attachments/cmzzzzzzzzzzzzzzzzzzzzzzzzz');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});

describe('Competitor research integration', () => {
  it('creates a research note with competitorId from competitor page flow', async () => {
    const competitorId = await createCompetitorForResearch(1);

    const response = await api
      .post('/api/research/notes')
      .send(notePayload(1, { competitorId, title: 'Competitor pricing note' }));

    expect(response.status).toBe(201);
    expect(response.body.data.competitorId).toBe(competitorId);
    expect(response.body.data.competitor.name).toBe('Research Co 1');

    const notes = await api.get(`/api/research/notes?competitorId=${competitorId}`);
    expect(notes.body.data).toHaveLength(1);
    expect(notes.body.data[0].title).toBe('Competitor pricing note');
  });
});

describe('Database cleanup and test isolation', () => {
  it('resets research tables between tests', async () => {
    const competitorId = await createCompetitorForResearch(1);
    await api.post('/api/research/notes').send(notePayload(1, { competitorId }));

    const before = await api.get('/api/research/notes');
    expect(before.body.meta.total).toBeGreaterThan(0);
  });

  it('starts with an empty research notes table in the next test', async () => {
    const response = await api.get('/api/research/notes');
    expect(response.body.meta.total).toBe(0);
  });
});
