import { AppError } from '../../lib/app-error.js';
import { prisma } from '../../lib/prisma.js';
import { buildPdf, toCsv, type PdfSection } from './pdf.js';
import type { CreateReportInput, ReportFormat, ReportType } from './report.schemas.js';

interface ReportDataset {
  title: string;
  subtitle: string;
  headers: string[];
  rows: (string | number)[][];
  sections: PdfSection[];
}

const TYPE_LABELS: Record<ReportType, string> = {
  COMPETITORS: 'Competitor profiles',
  COMPARISON: 'Competitor comparison',
  RESEARCH: 'Research findings',
  MARKET_TRENDS: 'Market trends',
  OPPORTUNITIES: 'Opportunity analysis',
  MARKET_INTELLIGENCE: 'Market intelligence summary',
};

function csvReport(dataset: ReportDataset): { buffer: Buffer; filename: string; mimeType: string } {
  return {
    buffer: Buffer.from(toCsv(dataset.headers, dataset.rows), 'utf8'),
    filename: `${dataset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`,
    mimeType: 'text/csv; charset=utf-8',
  };
}

function pdfReport(dataset: ReportDataset): { buffer: Buffer; filename: string; mimeType: string } {
  return {
    buffer: buildPdf(dataset.title, dataset.subtitle, dataset.sections),
    filename: `${dataset.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`,
    mimeType: 'application/pdf',
  };
}

async function buildDataset(type: ReportType): Promise<ReportDataset> {
  const generatedAt = new Date().toISOString().slice(0, 10);

  if (type === 'COMPETITORS' || type === 'COMPARISON') {
    const competitors = await prisma.competitor.findMany({
      include: {
        industry: true,
        services: { include: { service: true } },
        technologies: { include: { technology: true } },
      },
      orderBy: { name: 'asc' },
    });

    return {
      title: TYPE_LABELS[type],
      subtitle: `Generated ${generatedAt} · ${competitors.length} competitor profiles`,
      headers: ['Name', 'Industry', 'Location', 'Website', 'Services', 'Technologies'],
      rows: competitors.map((competitor) => [
        competitor.name,
        competitor.industry.name,
        competitor.location,
        competitor.website,
        competitor.services.map((entry) => entry.service.name).join('; '),
        competitor.technologies.map((entry) => entry.technology.name).join('; '),
      ]),
      sections: [
        {
          heading: 'Executive summary',
          lines: [`${competitors.length} competitor profiles captured across the workspace.`],
        },
        {
          heading: 'Competitors',
          lines: competitors.map(
            (competitor) =>
              `${competitor.name} — ${competitor.industry.name}, ${competitor.location}. Services: ${competitor.services
                .map((entry) => entry.service.name)
                .join(', ') || 'none recorded'}.`,
          ),
        },
      ],
    };
  }

  if (type === 'RESEARCH') {
    const notes = await prisma.researchNote.findMany({
      include: { competitor: true, evidence: true },
      orderBy: { createdAt: 'desc' },
    });

    return {
      title: TYPE_LABELS[type],
      subtitle: `Generated ${generatedAt} · ${notes.length} research notes`,
      headers: ['Title', 'Competitor', 'Category', 'Confidence', 'Verification', 'Evidence items'],
      rows: notes.map((note) => [
        note.title,
        note.competitor.name,
        note.category,
        note.confidence,
        note.verification,
        note.evidence.length,
      ]),
      sections: [
        {
          heading: 'Executive summary',
          lines: [`${notes.length} research notes with supporting evidence.`],
        },
        {
          heading: 'Findings',
          lines: notes.map(
            (note) =>
              `${note.title} (${note.competitor.name}) — ${note.confidence} confidence, ${note.verification}, ${note.evidence.length} evidence item(s).`,
          ),
        },
      ],
    };
  }

  if (type === 'MARKET_TRENDS') {
    const trends = await prisma.marketTrend.findMany({
      include: { industry: true },
      orderBy: { lastUpdated: 'desc' },
    });

    return {
      title: TYPE_LABELS[type],
      subtitle: `Generated ${generatedAt} · ${trends.length} market trends`,
      headers: ['Title', 'Industry', 'Category', 'Status', 'Confidence', 'Verification', 'Last updated'],
      rows: trends.map((trend) => [
        trend.title,
        trend.industry.name,
        trend.category,
        trend.status,
        trend.confidence,
        trend.verification,
        trend.lastUpdated.toISOString().slice(0, 10),
      ]),
      sections: [
        {
          heading: 'Executive summary',
          lines: [
            `${trends.length} trends tracked. Emerging: ${trends.filter((trend) => trend.status === 'EMERGING').length}, growing: ${trends.filter((trend) => trend.status === 'GROWING').length}, declining: ${trends.filter((trend) => trend.status === 'DECLINING').length}.`,
          ],
        },
        {
          heading: 'Trends',
          lines: trends.map(
            (trend) => `${trend.title} [${trend.status}] — ${trend.industry.name}, ${trend.category}. ${trend.description.slice(0, 220)}`,
          ),
        },
      ],
    };
  }

  if (type === 'OPPORTUNITIES') {
    const opportunities = await prisma.opportunity.findMany({
      include: { industry: true },
      orderBy: { score: 'desc' },
    });

    return {
      title: TYPE_LABELS[type],
      subtitle: `Generated ${generatedAt} · ${opportunities.length} opportunities`,
      headers: ['Title', 'Industry', 'Status', 'Confidence', 'Score'],
      rows: opportunities.map((opportunity) => [
        opportunity.title,
        opportunity.industry.name,
        opportunity.status,
        opportunity.confidence,
        opportunity.score,
      ]),
      sections: [
        {
          heading: 'Executive summary',
          lines: [
            `${opportunities.length} opportunities registered. High potential (70+): ${opportunities.filter((opportunity) => opportunity.score >= 70).length}.`,
          ],
        },
        {
          heading: 'Opportunities',
          lines: opportunities.map(
            (opportunity) =>
              `${opportunity.title} — score ${opportunity.score}/100, ${opportunity.status}, ${opportunity.industry.name}. Problem: ${opportunity.marketProblem.slice(0, 200)}`,
          ),
        },
      ],
    };
  }

  const [competitors, trends, opportunities, notes] = await Promise.all([
    prisma.competitor.count(),
    prisma.marketTrend.findMany({ include: { industry: true } }),
    prisma.opportunity.findMany({ include: { industry: true } }),
    prisma.researchNote.count(),
  ]);

  return {
    title: TYPE_LABELS[type],
    subtitle: `Generated ${generatedAt} · consolidated market intelligence`,
    headers: ['Metric', 'Value'],
    rows: [
      ['Competitors', competitors],
      ['Market trends', trends.length],
      ['Emerging trends', trends.filter((trend) => trend.status === 'EMERGING').length],
      ['Growing trends', trends.filter((trend) => trend.status === 'GROWING').length],
      ['Declining trends', trends.filter((trend) => trend.status === 'DECLINING').length],
      ['Opportunities', opportunities.length],
      ['High potential opportunities', opportunities.filter((opportunity) => opportunity.score >= 70).length],
      ['Research notes', notes],
    ],
    sections: [
      {
        heading: 'Executive summary',
        lines: [
          `${competitors} competitors, ${trends.length} trends, ${opportunities.length} opportunities and ${notes} research notes across the workspace.`,
        ],
      },
      {
        heading: 'Top opportunities',
        lines: opportunities
          .slice()
          .sort((a, b) => b.score - a.score)
          .slice(0, 10)
          .map((opportunity) => `${opportunity.title} — ${opportunity.score}/100 (${opportunity.industry.name})`),
      },
      {
        heading: 'Recent trends',
        lines: trends
          .slice()
          .sort((a, b) => b.lastUpdated.getTime() - a.lastUpdated.getTime())
          .slice(0, 10)
          .map((trend) => `${trend.title} — ${trend.status} (${trend.industry.name})`),
      },
    ],
  };
}

export interface ReportDto {
  id: string;
  title: string;
  type: string;
  format: string;
  filename: string;
  mimeType: string;
  size: number;
  summary: string | null;
  createdAt: string;
}

function statusLabel(type: ReportType, format: ReportFormat): string {
  return `${TYPE_LABELS[type]} (${format})`;
}

export async function createReport(input: CreateReportInput): Promise<ReportDto> {
  const dataset = await buildDataset(input.type);
  const title = input.title ?? `${TYPE_LABELS[input.type]} — ${new Date().toISOString().slice(0, 10)}`;
  const generated =
    input.format === 'CSV'
      ? csvReport({ ...dataset, title })
      : pdfReport({ ...dataset, title });

  const record = await prisma.report.create({
    data: {
      title,
      type: input.type,
      format: input.format,
      filename: generated.filename,
      mimeType: generated.mimeType,
      size: generated.buffer.length,
      summary: statusLabel(input.type, input.format),
      content: Uint8Array.from(generated.buffer),
    },
  });

  return {
    id: record.id,
    title: record.title,
    type: record.type,
    format: record.format,
    filename: record.filename,
    mimeType: record.mimeType,
    size: record.size,
    summary: record.summary,
    createdAt: record.createdAt.toISOString(),
  };
}

export async function listReports(): Promise<ReportDto[]> {
  const records = await prisma.report.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
  });

  return records.map((record) => ({
    id: record.id,
    title: record.title,
    type: record.type,
    format: record.format,
    filename: record.filename,
    mimeType: record.mimeType,
    size: record.size,
    summary: record.summary,
    createdAt: record.createdAt.toISOString(),
  }));
}

export async function getReportFile(id: string) {
  const record = await prisma.report.findUnique({ where: { id } });
  if (!record) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
  return { filename: record.filename, mimeType: record.mimeType, content: Buffer.from(record.content) };
}

export async function deleteReport(id: string): Promise<void> {
  const record = await prisma.report.findUnique({ where: { id } });
  if (!record) throw new AppError(404, 'REPORT_NOT_FOUND', 'Report not found');
  await prisma.report.delete({ where: { id } });
}
