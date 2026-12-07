import { Download, FileBarChart2, FileText, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Field, Input, Select } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { TableSkeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { ApiError, reportsApi } from '../lib/api';
import type { CreateReportInput, ReportRecord } from '../lib/types';
import { formatDateTime } from '../lib/utils';

const REPORT_TYPES = [
  { value: 'COMPETITORS', label: 'Competitor profiles' },
  { value: 'COMPARISON', label: 'Competitor comparison' },
  { value: 'RESEARCH', label: 'Research findings' },
  { value: 'MARKET_TRENDS', label: 'Market trends' },
  { value: 'OPPORTUNITIES', label: 'Opportunity analysis' },
  { value: 'MARKET_INTELLIGENCE', label: 'Overall market intelligence' },
] as const;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ReportsPage() {
  useDocumentTitle('Reports');

  const toast = useToast();
  const { data, loading, error, refetch } = useApiQuery<{ data: ReportRecord[] }>(
    (signal) => reportsApi.list(signal),
    [],
  );

  const [type, setType] = useState<CreateReportInput['type']>('MARKET_INTELLIGENCE');
  const [format, setFormat] = useState<CreateReportInput['format']>('PDF');
  const [title, setTitle] = useState('');
  const [generating, setGenerating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [downloadId, setDownloadId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<ReportRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const generate = async () => {
    setFormError(null);
    setGenerating(true);
    try {
      const response = await reportsApi.generate({
        type,
        format,
        title: title.trim() || undefined,
      });
      toast.push({
        tone: 'success',
        title: 'Report generated',
        description: `${response.data.filename} is ready to download.`,
      });
      setTitle('');
      refetch();
    } catch (requestError) {
      setFormError(
        requestError instanceof ApiError ? requestError.message : 'Unable to generate the report.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const download = async (report: ReportRecord) => {
    setDownloadId(report.id);
    try {
      const file = await reportsApi.download(report.id);
      const url = URL.createObjectURL(file.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = file.filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to download report',
        description: requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
    } finally {
      setDownloadId(null);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await reportsApi.remove(pendingDelete.id);
      toast.push({ tone: 'success', title: 'Report deleted', description: `${pendingDelete.title} was removed.` });
      setPendingDelete(null);
      refetch();
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete report',
        description: requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const reports = data?.data ?? [];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Reports & export"
        title="Reports"
        description="Generate PDF reports and CSV exports from live competitor, research, trend and opportunity data."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.4fr]">
        <Card>
          <CardHeader title="Generate a report" description="Exports use current database records." />
          <CardContent className="space-y-4">
            {formError ? (
              <p role="alert" className="rounded-none border border-rose-500/20 bg-rose-500/[0.06] p-2.5 text-xs text-rose-100/90">
                {formError}
              </p>
            ) : null}

            <Field label="Report type" htmlFor="report-type">
              <Select id="report-type" value={type} onChange={(event) => setType(event.target.value)}>
                {REPORT_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Format" htmlFor="report-format" hint="PDF for reading, CSV for spreadsheets.">
              <Select id="report-format" value={format} onChange={(event) => setFormat(event.target.value)}>
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
              </Select>
            </Field>

            <Field label="Title" htmlFor="report-title" hint="Optional — a dated title is used by default.">
              <Input
                id="report-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Q4 market intelligence review"
              />
            </Field>

            <Button className="w-full" onClick={() => void generate()} loading={generating}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Generate report
            </Button>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">Report history</h2>
              {data ? <Badge variant="muted">{reports.length}</Badge> : null}
            </div>
          </div>

          {error ? (
            <ErrorState message={error.message} onRetry={refetch} />
          ) : loading ? (
            <div className="p-4 sm:p-5">
              <TableSkeleton rows={4} />
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={FileBarChart2}
              title="No reports yet"
              description="Generate your first PDF or CSV export to see it listed here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] tracking-[0.12em] text-muted/60 uppercase">
                    <th className="px-5 py-3 font-medium">Report</th>
                    <th className="px-4 py-3 font-medium">Format</th>
                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Size</th>
                    <th className="hidden px-4 py-3 font-medium xl:table-cell">Created</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {reports.map((report) => (
                    <tr key={report.id} className="border-b border-line last:border-0">
                      <td className="px-5 py-3.5">
                        <div className="flex items-start gap-2">
                          <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/60" aria-hidden="true" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-ink">{report.title}</p>
                            <p className="mt-0.5 truncate text-[11px] text-muted">{report.filename}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline">{report.format}</Badge>
                      </td>
                      <td className="hidden px-4 py-3.5 text-[11px] text-muted lg:table-cell">
                        {formatSize(report.size)}
                      </td>
                      <td className="hidden px-4 py-3.5 text-[11px] whitespace-nowrap text-muted xl:table-cell">
                        {formatDateTime(report.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="secondary"
                            size="icon-sm"
                            onClick={() => void download(report)}
                            loading={downloadId === report.id}
                            aria-label={`Download ${report.title}`}
                          >
                            <Download className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="danger-ghost"
                            size="icon-sm"
                            onClick={() => setPendingDelete(report)}
                            aria-label={`Delete ${report.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete report?"
        warning="The generated file will be permanently deleted and cannot be recovered."
        description={
          pendingDelete
            ? `You are about to permanently delete ${pendingDelete.title}.`
            : 'This report will be permanently deleted.'
        }
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
