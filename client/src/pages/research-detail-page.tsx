import {
  Download,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Button, buttonStyles } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { PageHeader } from '../components/ui/page-header';
import { Pagination } from '../components/ui/pagination';
import { TableSkeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { researchApi } from '../lib/api';
import type { ResearchAttachment, ResearchNote } from '../lib/types';
import { formatDate } from '../lib/utils';

function ConfidenceBadge({ value }: { value: string }) {
  const config: Record<string, { color: string; text: string }> = {
    HIGH: { color: 'text-green-400', text: 'High' },
    MEDIUM: { color: 'text-amber-400', text: 'Medium' },
    LOW: { color: 'text-rose-400', text: 'Low' },
  };
  const c = config[value] ?? { color: 'text-muted', text: value };
  return (
    <Badge variant="outline" className={`text-[10px] ${c.color}`}>
      {c.text}
    </Badge>
  );
}

export function ResearchDetailPage() {
  useDocumentTitle('Research Note');
  const { id } = useParams();
  const [, setParams] = useSearchParams();
  const toast = useToast();

  const {
    data: noteData,
    loading,
    error,
    refetch,
  } = useApiQuery<{ data: ResearchNote }>(
    (signal) => researchApi.getNote(id ?? '', signal),
    [id],
  );

  const note = noteData?.data;

  const [attachments, setAttachments] = useState<ResearchAttachment[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState<{ id: string; percent: number } | null>(null);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [pendingAttachmentDelete, setPendingAttachmentDelete] = useState<string | null>(null);
  const [deletingAttachment, setDeletingAttachment] = useState(false);

  const loadAttachments = async () => {
    if (!id) return;
    try {
      const result = await researchApi.listAttachments(id);
      setAttachments(result.data);
    } catch {
      setAttachmentError('Failed to load attachments');
    }
  };

  const handleUpload = async (event: React.FormEvent) => {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const fileInput = form.elements.namedItem('file') as HTMLInputElement | null;
    const file = fileInput?.files?.[0];
    if (!file || !id) return;

    setAttachmentError(null);
    setUploadingAttachment({ id: '', percent: 0 });

    try {
      await researchApi.uploadAttachment(id, file, (percent) => {
        setUploadingAttachment({ id: file.name, percent });
      });
      setUploadingAttachment(null);
      form.reset();
      await loadAttachments();
      toast.push({ tone: 'success', title: 'Attachment uploaded' });
    } catch (requestError) {
      setUploadingAttachment(null);
      setAttachmentError(requestError instanceof Error ? requestError.message : 'Upload failed');
      toast.push({ tone: 'error', title: 'Upload failed', description: attachmentError ?? undefined });
    }
  };

  const handleDownload = async (attachment: ResearchAttachment) => {
    try {
      const { blob, filename } = await researchApi.downloadAttachment(attachment.id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename ?? attachment.originalName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Download failed',
        description: requestError instanceof Error ? requestError.message : 'Unexpected error',
      });
    }
  };

  const confirmDeleteAttachment = async () => {
    if (!pendingAttachmentDelete) return;
    setDeletingAttachment(true);
    try {
      await researchApi.deleteAttachment(pendingAttachmentDelete);
      setAttachments((prev) => prev.filter((a) => a.id !== pendingAttachmentDelete));
      toast.push({ tone: 'success', title: 'Attachment deleted' });
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete attachment',
        description: requestError instanceof Error ? requestError.message : 'Unexpected error',
      });
    } finally {
      setDeletingAttachment(false);
      setPendingAttachmentDelete(null);
    }
  };

  const [evidenceQuery, setEvidenceQuery] = useState<{
    competitorId?: string;
    noteId?: string;
    sort?: 'collectedAt' | 'createdAt';
    order?: 'asc' | 'desc';
    page: number;
    limit: number;
  }>({ noteId: id ?? undefined, page: 1, limit: 10 });

  const {
    data: evidenceResult,
    loading: evidenceLoading,
    error: evidenceError,
  } = useApiQuery(
    (signal) => researchApi.listEvidence(evidenceQuery, signal),
    [JSON.stringify(evidenceQuery)],
  );

  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const confirmDelete = async () => {
    if (!id || !pendingDelete) return;
    setDeleting(true);
    try {
      await researchApi.removeNote(id);
      toast.push({ tone: 'success', title: 'Note deleted' });
      setParams(new URLSearchParams(), { replace: true });
      setPendingDelete(null);
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete note',
        description: requestError instanceof Error ? requestError.message : 'Unexpected error',
      });
    } finally {
      setDeleting(false);
    }
  };

  if (error) return <ErrorState message={error.message} onRetry={refetch} />;
  if (!id || !note) return loading ? (
    <div className="p-4"><TableSkeleton rows={6} /></div>
  ) : (
    <EmptyState icon={Plus} title="Note not found" description="This research note does not exist or was removed." className="py-6" />
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research workspace"
        title={note.title}
        description={note.description}
        actions={
          <>
            <Link to={`/research/notes/${note.id}/edit`} className={buttonStyles({ size: 'md' })}>
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>
            <Link to="/research/notes" className={buttonStyles({ variant: 'ghost', size: 'md' })}>
              Back to notes
            </Link>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
        <div className="space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline" className="max-w-[140px] truncate">{note.category}</Badge>
              <ConfidenceBadge value={note.confidence} />
              <Badge variant="outline" className="max-w-[140px] truncate">{note.verification}</Badge>
              {note.tags.map((tag) => (
                <span key={tag} className="rounded-md border border-line bg-surface-soft px-1.5 py-0.5 text-[10px] text-ink-soft">{tag}</span>
              ))}
            </div>
            <div className="flex items-center gap-1 text-[10px] text-muted/60">
              <span>Updated {formatDate(note.updatedAt)}</span>
            </div>
          </div>

          <Link to={`/competitors/${note.competitorId}`} className="inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-ink">
            View competitor: {note.competitor.name}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </Link>

          <Card>
            <CardHeader title="Evidence" />
            <CardContent className="pt-4">
              {evidenceError ? (
                <ErrorState message={evidenceError.message} onRetry={refetch} />
              ) : evidenceLoading ? (
                <div className="h-24"><TableSkeleton rows={4} /></div>
              ) : !evidenceResult || evidenceResult.data.length === 0 ? (
                <EmptyState icon={Plus} title="No evidence" description="Add source URLs and excerpts to support this note." className="py-6" />
              ) : (
                <div className="divide-y divide-line">
                  {evidenceResult.data.map((ev) => (
                    <div key={ev.id} className="p-3 last:border-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1 text-[10px] text-muted/60 mb-1">
                            <span>Collected {formatDate(ev.collectedAt)}</span>
                          </div>
                          <a href={ev.sourceUrl} target="_blank" rel="noopener noreferrer" className="block truncate text-[12px] font-medium text-ink transition hover:text-ink" title={ev.sourceUrl}>
                            {ev.sourceTitle}
                          </a>
                          {ev.sourceExcerpt && (
                            <p className="mt-1 text-[11px] text-ink-soft">{ev.sourceExcerpt}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {evidenceResult?.meta && (
                <div className="border-t border-line pt-3">
                  <Pagination meta={evidenceResult.meta} onPageChange={(page) => setEvidenceQuery({ ...evidenceQuery, page })} />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader title="Attachments" />
            <CardContent className="pt-4">
              {attachmentError && (
                <div className="mb-3 p-2 rounded-none border border-warning-text/40 bg-warning-text/5 text-warning-text text-xs">
                  {attachmentError}
                </div>
              )}
              {attachments.length === 0 && !attachmentError && (
                <EmptyState icon={Plus} title="No attachments" description="Upload files to support this research note." className="py-4" />
              )}
              {attachments.length > 0 && (
                <div className="divide-y divide-line">
                  {attachments.map((att) => (
                    <div key={att.id} className="p-3 flex items-center justify-between last:border-0">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <Download className="h-3.5 w-3.5 text-ink-soft" aria-hidden="true" />
                          <a
                            href="#"
                            onClick={(e) => {
                              e.preventDefault();
                              handleDownload(att);
                            }}
                            className="block truncate text-[12px] font-medium text-ink transition hover:text-ink"
                            title={att.originalName}
                          >
                            {att.originalName}
                          </a>
                          <span className="text-[10px] text-muted/60 ml-1">({(att.size / 1024).toFixed(1)} KB)</span>
                        </div>
                        <div className="text-[10px] text-muted">
                          {att.mimeType} · {formatDate(att.createdAt)}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setPendingAttachmentDelete(att.id)}
                        className="p-1.5 hover:bg-red-500/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-4 pt-4 border-t border-line">
                <form onSubmit={handleUpload} className="space-y-2">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-muted">Upload file</label>
                  <div className="flex flex-col gap-2">
                    <input
                      type="file"
                      name="file"
                      accept=".pdf,.docx,.txt,.csv,.png,.jpg,.jpeg"
                      className="block w-full text-xs text-ink file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:text-sm file:font-medium file:bg-surface-feature file:text-ink hover:file:bg-brand-200"
                      disabled={uploadingAttachment !== null}
                    />
                    <Button type="submit" size="sm" disabled={uploadingAttachment !== null}>
                      {uploadingAttachment ? (
                        <>
                          <div className="w-full h-1 bg-surface-soft rounded-full overflow-hidden mb-2">
                            <div className="h-full bg-brand-300" style={{ width: `${uploadingAttachment.percent}%` }} />
                          </div>
                          Uploading {uploadingAttachment.percent}%
                        </>
                      ) : (
                        <>
                          <Upload className="h-3 w-3 mr-1.5" aria-hidden="true" />
                          Attach file
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card>
            <CardHeader title="Summary" />
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Competitor</span>
                <span className="text-[12px] text-ink">{note.competitor.name}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Confidence</span>
                <ConfidenceBadge value={note.confidence} />
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Verification</span>
                <Badge variant="outline" className="text-[10px]">{note.verification}</Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Evidence</span>
                <span className="text-[12px] text-ink">{note.evidence.length}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted">Attachments</span>
                <span className="text-[12px] text-ink">{note.attachments.length}</span>
              </div>
            </CardContent>
          </Card>

          <Button variant="danger" size="sm" onClick={() => setPendingDelete(note.id)} className="w-full">
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Delete note
          </Button>

          <ConfirmDialog
            open={Boolean(pendingDelete)}
            title="Delete research note?"
            description="This note and its evidence will be permanently removed."
            busy={deleting}
            onClose={() => setPendingDelete(null)}
            onConfirm={confirmDelete}
          />

          <ConfirmDialog
            open={Boolean(pendingAttachmentDelete)}
            title="Delete attachment?"
            description="The attached file will be permanently removed from this note."
            busy={deletingAttachment}
            onClose={() => setPendingAttachmentDelete(null)}
            onConfirm={confirmDeleteAttachment}
          />
        </aside>
      </div>
    </div>
  );
}