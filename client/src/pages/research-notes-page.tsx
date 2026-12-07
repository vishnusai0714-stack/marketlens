import {
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Button, buttonStyles } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Input, Select } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { Pagination } from '../components/ui/pagination';
import { TableSkeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDebouncedValue } from '../hooks/use-debounced-value';
import { useDocumentTitle } from '../hooks/use-document-title';
import { researchApi } from '../lib/api';
import type { ResearchNoteListResponse, ResearchNoteQuery } from '../lib/types';
import { cn, formatDate, pluralize } from '../lib/utils';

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

export function ResearchNotesPage() {
  useDocumentTitle('Research Notes');
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const [searchInput, setSearchInput] = useState(params.get('search') ?? '');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const lastPushedSearch = useRef(params.get('search') ?? '');

  useEffect(() => {
    const current = params.get('search') ?? '';
    if (current !== lastPushedSearch.current) {
      setSearchInput(current);
      lastPushedSearch.current = current;
    }
  }, [params]);

  useEffect(() => {
    const next = debouncedSearch.trim();
    if (next === (params.get('search') ?? '')) return;
    lastPushedSearch.current = next;
    setParams((previous) => {
      const n = new URLSearchParams(previous);
      if (next) n.set('search', next);
      else n.delete('search');
      n.delete('page');
      return n;
    }, { replace: true });
  }, [debouncedSearch]);

  const query: ResearchNoteQuery = useMemo(() => ({
    search: params.get('search') || undefined,
    category: params.get('category') || undefined,
    confidence: params.get('confidence') || undefined,
    verification: params.get('verification') || undefined,
    competitorId: params.get('competitorId') || undefined,
    sort: (params.get('sort') as ResearchNoteQuery['sort']) || 'updatedAt',
    order: (params.get('order') as ResearchNoteQuery['order']) || 'desc',
    page: Math.max(1, Number(params.get('page')) || 1),
    limit: 10,
  }), [params]);

  const queryKey = params.toString();
  const {
    data: result,
    loading,
    error,
    refetch,
  } = useApiQuery<ResearchNoteListResponse>(
    (signal) => researchApi.listNotes(query, signal),
    [queryKey],
  );

  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const setFilter = (key: string, value: string) => {
    setParams((previous) => {
      const n = new URLSearchParams(previous);
      if (value) n.set(key, value);
      else n.delete(key);
      n.delete('page');
      return n;
    }, { replace: true });
  };

  const setPage = (page: number) => {
    setParams((previous) => {
      const n = new URLSearchParams(previous);
      if (page <= 1) n.delete('page');
      else n.set('page', String(page));
      return n;
    }, { replace: true });
  };

  const clearAll = () => {
    lastPushedSearch.current = '';
    setSearchInput('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await researchApi.removeNote(pendingDelete);
      toast.push({ tone: 'success', title: 'Note deleted' });
      setPendingDelete(null);
      refetch();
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

  const metaData = result?.meta;
  const from = metaData && metaData.total > 0 ? (metaData.page - 1) * metaData.limit + 1 : 0;
  const to = metaData ? Math.min(metaData.page * metaData.limit, metaData.total) : 0;

  const activeFilters = [
    { key: 'search', value: params.get('search') },
    { key: 'category', value: params.get('category') },
    { key: 'confidence', value: params.get('confidence') },
    { key: 'verification', value: params.get('verification') },
    { key: 'competitorId', value: params.get('competitorId') },
  ].filter((f) => Boolean(f.value));

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research workspace"
        title="Research notes"
        description="Organize findings, confidence ratings and verification status for each competitor."
        actions={
          <Link to="/research/notes/new" className={buttonStyles({ size: 'md' })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add note
          </Link>
        }
      />

      <Card className="p-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <div className="relative min-w-0 flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search notes by title or description…"
              aria-label="Search notes"
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 sm:ml-auto">
            <Select
              value={params.get('confidence') ?? ''}
              onChange={(e) => setFilter('confidence', e.target.value)}
              aria-label="Filter by confidence"
              className="text-xs"
            >
              <option value="">All confidence</option>
              {[{ label: 'High', value: 'HIGH' }, { label: 'Medium', value: 'MEDIUM' }, { label: 'Low', value: 'LOW' }].map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </Select>
            <Select
              value={params.get('verification') ?? ''}
              onChange={(e) => setFilter('verification', e.target.value)}
              aria-label="Filter by verification"
              className="text-xs"
            >
              <option value="">All verification</option>
              <option value="VERIFIED">Verified</option>
              <option value="UNVERIFIED">Unverified</option>
              <option value="IN_REVIEW">In review</option>
            </Select>
            {activeFilters.length > 0 ? (
              <Button variant="ghost" size="sm" onClick={clearAll}>Clear</Button>
            ) : null}
          </div>
        </div>
      </Card>

      {error ? (
        <ErrorState message={error.message} onRetry={refetch} />
      ) : loading ? (
        <div className="p-4"><TableSkeleton rows={6} /></div>
      ) : !result || result.data.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No research notes"
          description="Create your first research note to capture findings and evidence."
          action={
            <Link to="/research/notes/new" className={buttonStyles({ size: 'md' })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add note
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">All research notes</h2>
              {metaData && (
                <Badge variant="muted">
                  {metaData.total} {pluralize(metaData.total, 'note')}
                </Badge>
              )}
            </div>
            {metaData && (
              <p className="hidden text-[11px] text-muted sm:block">
                Showing {from}–{to} of {metaData.total}
              </p>
            )}
          </div>

          <div className="divide-y divide-line">
            {result.data.map((note) => (
              <div key={note.id} className="group border-b border-line last:border-0 py-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <Link to={`/research/notes/${note.id}`} className="block truncate text-[13px] font-medium text-ink transition group-hover:text-ink">
                      {note.title}
                    </Link>
                    <p className="mt-0.5 truncate text-[11px] text-muted">{note.competitor.name}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Badge variant="outline" className="max-w-[120px] truncate">{note.category}</Badge>
                      <ConfidenceBadge value={note.confidence} />
                      <Badge variant="outline" className="max-w-[120px] truncate">{note.verification}</Badge>
                      {note.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="rounded-md border border-line bg-surface-soft px-1.5 py-0.5 text-[10px] text-ink-soft">{tag}</span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Link to={`/research/notes/${note.id}`} className={buttonStyles({ variant: 'ghost', size: 'icon-sm' })} aria-label={`View ${note.title}`}>
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <Link to={`/research/notes/${note.id}/edit`} className={buttonStyles({ variant: 'ghost', size: 'icon-sm' })} aria-label={`Edit ${note.title}`}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(note.id)}
                      className={cn(buttonStyles({ variant: 'danger-ghost', size: 'icon-sm' }), 'border-transparent')}
                      aria-label={`Delete ${note.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-[10px] text-muted/60">
                  <span>Updated {formatDate(note.updatedAt)}</span>
                  <span className="hidden sm:inline">{note.evidence.length} evidence · {note.attachments.length} attachments</span>
                </div>
              </div>
            ))}
          </div>

          {metaData && (
            <div className="border-t border-line px-4 py-3 sm:px-5">
              <Pagination meta={metaData} onPageChange={setPage} />
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete research note?"
        description="This note and its evidence and attachments will be permanently removed."
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={confirmDelete}
      />
    </div>
  );
}