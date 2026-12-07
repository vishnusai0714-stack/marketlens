/**
 * Minimal, dependency-free PDF writer for plain-text reports.
 * Produces a valid multi-page PDF using the built-in Helvetica font.
 */

const PAGE_WIDTH = 595;
const PAGE_HEIGHT = 842;
const MARGIN = 50;
const FONT_SIZE = 11;
const LEADING = 15;
const MAX_CHARS = 90;

export interface PdfSection {
  heading?: string;
  lines: string[];
}

function escapeText(value: string): string {
  const ascii = value.replace(/[^\x20-\x7E]/g, '?');
  return ascii.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrap(line: string, width = MAX_CHARS): string[] {
  if (line.length <= width) return [line];
  const words = line.split(/\s+/);
  const result: string[] = [];
  let current = '';
  for (const word of words) {
    if ((current + ' ' + word).trim().length > width) {
      if (current) result.push(current);
      current = word;
    } else {
      current = current ? `${current} ${word}` : word;
    }
  }
  if (current) result.push(current);
  return result;
}

export function buildPdf(title: string, subtitle: string, sections: PdfSection[]): Buffer {
  const lines: string[] = [];
  lines.push(title);
  lines.push(subtitle);
  lines.push('');

  for (const section of sections) {
    if (section.heading) {
      lines.push('');
      lines.push(section.heading.toUpperCase());
    }
    for (const line of section.lines) {
      lines.push(...wrap(line));
    }
  }

  const linesPerPage = Math.floor((PAGE_HEIGHT - MARGIN * 2) / LEADING);
  const pages: string[][] = [];
  for (let index = 0; index < lines.length; index += linesPerPage) {
    pages.push(lines.slice(index, index + linesPerPage));
  }
  if (pages.length === 0) pages.push(['']);

  const objects: string[] = [];
  const pageObjectIds: number[] = [];
  const contentObjectIds: number[] = [];

  // Object 1: catalog (placeholder, filled below), 2: pages, 3: font.
  objects.push('<< /Type /Catalog /Pages 2 0 R >>');
  objects.push(''); // pages object placeholder
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');

  pages.forEach((pageLines, pageIndex) => {
    const contentId = objects.length + 2;
    const pageId = objects.length + 1;
    pageObjectIds.push(pageId);
    contentObjectIds.push(contentId);

    const body = pageLines
      .map((line, lineIndex) => {
        const y = PAGE_HEIGHT - MARGIN - lineIndex * LEADING;
        return `BT /F1 ${FONT_SIZE} Tf 1 0 0 1 ${MARGIN} ${y} Tm (${escapeText(line)}) Tj ET`;
      })
      .join('\n');

    const footer = `BT /F1 9 Tf 1 0 0 1 ${MARGIN} 25 Tm (MarketLens report - page ${pageIndex + 1} of ${pages.length}) Tj ET`;

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    objects.push(`<< /Length ${Buffer.byteLength(body + '\n' + footer)} >>\nstream\n${body}\n${footer}\nendstream`);
  });

  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [];
  objects.forEach((object, index) => {
    offsets.push(Buffer.byteLength(pdf));
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });

  const xrefOffset = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const offset of offsets) {
    pdf += `${offset.toString().padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'latin1');
}

export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escapeCell = (value: string | number | null | undefined): string => {
    const text = value === null || value === undefined ? '' : String(value);
    if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
    return text;
  };
  const lines = [headers.map(escapeCell).join(',')];
  for (const row of rows) lines.push(row.map(escapeCell).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}
