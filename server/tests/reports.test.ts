import { beforeEach, describe, expect, it } from 'vitest';
import { api, createCompetitor, resetDatabase } from './helpers.js';

beforeEach(resetDatabase);

async function createReport(overrides: { type?: string; format?: string; title?: string } = {}) {
  const response = await api.post('/api/reports').send({
    type: 'MARKET_INTELLIGENCE',
    format: 'PDF',
    ...overrides,
  });
  if (response.status !== 201) {
    throw new Error(`Report creation failed (${response.status}): ${JSON.stringify(response.body)}`);
  }
  return response.body.data;
}

describe('POST /api/reports', () => {
  it('generates a PDF report from live data', async () => {
    await createCompetitor();

    const report = await createReport({ type: 'COMPETITORS', format: 'PDF' });

    expect(report).toMatchObject({
      type: 'COMPETITORS',
      format: 'PDF',
      mimeType: 'application/pdf',
    });
    expect(report.filename.endsWith('.pdf')).toBe(true);
    expect(report.size).toBeGreaterThan(500);
  });

  it('generates a CSV report with a UTF-8 BOM', async () => {
    await createCompetitor();

    const report = await createReport({ type: 'COMPETITORS', format: 'CSV' });
    expect(report.mimeType).toContain('text/csv');

    const download = await api.get(`/api/reports/${report.id}/download`);
    expect(download.status).toBe(200);
    expect(download.text.startsWith('\uFEFF')).toBe(true);
    expect(download.text).toContain('Acme Labs 1');
  });

  it('rejects invalid report types', async () => {
    const response = await api.post('/api/reports').send({ type: 'NOT_REAL', format: 'PDF' });
    expect(response.status).toBe(422);
  });

  it('rejects unsupported formats', async () => {
    const response = await api.post('/api/reports').send({ type: 'COMPETITORS', format: 'XLSX' });
    expect(response.status).toBe(422);
  });
});

describe('GET /api/reports', () => {
  it('lists generated reports newest first', async () => {
    await createReport({ title: 'First report' });
    await createReport({ title: 'Second report', format: 'CSV' });

    const response = await api.get('/api/reports');
    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(2);
    expect(response.body.data[0].title).toBe('Second report');
  });
});

describe('downloads and deletion', () => {
  it('serves the stored file with attachment headers', async () => {
    const report = await createReport({ title: 'Header check' });

    const download = await api.get(`/api/reports/${report.id}/download`);
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toContain('application/pdf');
    expect(download.headers['content-disposition']).toContain('attachment');
    expect(download.body.length).toBe(report.size);
  });

  it('returns 404 for a missing report', async () => {
    const response = await api.get('/api/reports/does-not-exist/download');
    expect(response.status).toBe(404);
  });

  it('deletes a report', async () => {
    const report = await createReport();

    const removal = await api.delete(`/api/reports/${report.id}`);
    expect(removal.status).toBe(204);

    const list = await api.get('/api/reports');
    expect(list.body.data).toHaveLength(0);
  });

  it('returns 404 when deleting an unknown report', async () => {
    const response = await api.delete('/api/reports/does-not-exist');
    expect(response.status).toBe(404);
  });
});
