import { ArrowUpDown, Plus, Search, SlidersHorizontal, Trash2, TrendingUp, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Button, buttonStyles } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Field, Input, Select, Textarea } from '../components/ui/input';
import { Modal } from '../components/ui/modal';
import { PageHeader } from '../components/ui/page-header';
import { Pagination } from '../components/ui/pagination';
import { TableSkeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDebouncedValue } from '../hooks/use-debounced-value';
import { useDocumentTitle } from '../hooks/use-document-title';
import { ApiError, marketTrendsApi, metaApi } from '../lib/api';
import type {
  MarketTrend,
  MarketTrendInput,
  MarketTrendListResponse,
  MarketTrendQuery,
  MetaResponse,
} from '../lib/types';
import { formatDate, pluralize } from '../lib/utils';

const STATUSES = ['EMERGING', 'GROWING', 'STABLE', 'DECLINING'] as const;
const ORIGINS = ['HUMAN_RESEARCH', 'AI_GENERATED', 'IMPORTED'] as const;
const CONFIDENCES = ['LOW', 'MEDIUM', 'HIGH'] as const;
const VERIFICATIONS = ['UNVERIFIED', 'VERIFIED', 'DISPUTED'] as const;

const SORT_OPTIONS = [
  { value: 'lastUpdated:desc', label: 'Recently updated' },
  { value: 'firstObserved:desc', label: 'Newest observed' },
  { value: 'title:asc', label: 'Title A–Z' },
  { value: 'title:desc', label: 'Title Z–A' },
  { value: 'status:asc', label: 'Status A–Z' },
] as const;

function statusVariant(status: string) {
  if (status === 'GROWING') return 'brand' as const;
  if (status === 'DECLINING') return 'danger' as const;
  return 'outline' as const;
}

function FilterChip({ label, onRemove }: { label: string; onRemove: () => void }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-soft py-0.5 pr-0.5 pl-2 text-[11px] text-ink-soft">
      {label}
      <button
        type="button"
        onClick={onRemove}
        className="rounded p-0.5 text-muted transition hover:bg-surface-soft hover:text-ink"
        aria-label={`Remove filter ${label}`}
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

interface CreateFormState {
  title: string;
  description: string;
  industryId: string;
  category: string;
  status: string;
  origin: string;
  confidence: string;
  verification: string;
  sourceUrl: string;
  sourceTitle: string;
}

const EMPTY_FORM: CreateFormState = {
  title: '',
  description: '',
  industryId: '',
  category: '',
  status: 'EMERGING',
  origin: 'HUMAN_RESEARCH',
  confidence: 'MEDIUM',
  verification: 'UNVERIFIED',
  sourceUrl: '',
  sourceTitle: '',
};

export function MarketTrendsPage() {
  useDocumentTitle('Market trends');
  const [params, setParams] = useSearchParams();
  const toast = useToast();

  const urlSearch = params.get('search') ?? '';
  const [searchInput, setSearchInput] = useState(urlSearch);
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const lastPushedSearch = useRef(urlSearch);

  useEffect(() => {
    if (urlSearch !== lastPushedSearch.current) {
      setSearchInput(urlSearch);
      lastPushedSearch.current = urlSearch;
    }
  }, [urlSearch]);

  useEffect(() => {
    const nextSearch = debouncedSearch.trim();
    if (nextSearch === urlSearch) return;
    lastPushedSearch.current = nextSearch;
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (nextSearch) next.set('search', nextSearch);
        else next.delete('search');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  }, [debouncedSearch, urlSearch, setParams]);

  const query = useMemo<MarketTrendQuery>(
    () => ({
      search: params.get('search') || undefined,
      industryId: params.get('industryId') || undefined,
      status: params.get('status') || undefined,
      confidence: params.get('confidence') || undefined,
      sort: (params.get('sort') as MarketTrendQuery['sort']) || 'lastUpdated',
      order: (params.get('order') as MarketTrendQuery['order']) || 'desc',
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: 10,
    }),
    [params],
  );

  const queryKey = params.toString();
  const { data: result, loading, error, refetch } = useApiQuery<MarketTrendListResponse>(
    (signal) => marketTrendsApi.list(query, signal),
    [queryKey],
  );
  const { data: meta } = useApiQuery<MetaResponse>((signal) => metaApi.get(signal), []);

  const [pendingDelete, setPendingDelete] = useState<MarketTrend | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState<CreateFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const setFilter = (key: string, value: string) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  };

  const setPage = (page: number) => {
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (page <= 1) next.delete('page');
        else next.set('page', String(page));
        return next;
      },
      { replace: true },
    );
  };

  const clearAll = () => {
    lastPushedSearch.current = '';
    setSearchInput('');
    setParams(new URLSearchParams(), { replace: true });
  };

  const activeFilters = [
    { key: 'search', value: params.get('search') },
    { key: 'industryId', value: params.get('industryId') },
    { key: 'status', value: params.get('status') },
    { key: 'confidence', value: params.get('confidence') },
  ].filter((filter) => Boolean(filter.value));

  const sortValue = `${query.sort}:${query.order}`;

  const onSortChange = (value: string) => {
    const [sort, order] = value.split(':');
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        next.set('sort', sort ?? 'lastUpdated');
        next.set('order', order ?? 'desc');
        next.delete('page');
        return next;
      },
      { replace: true },
    );
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await marketTrendsApi.remove(pendingDelete.id);
      toast.push({ tone: 'success', title: 'Trend deleted', description: `${pendingDelete.title} was removed.` });
      setPendingDelete(null);
      const currentPage = query.page ?? 1;
      if (result && result.data.length === 1 && currentPage > 1) setPage(currentPage - 1);
      else refetch();
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete trend',
        description: requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, industryId: meta?.industries[0]?.id ?? '' });
    setFormError(null);
    setCreateOpen(true);
  };

  const submitCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (form.title.trim().length < 2) return setFormError('Title must be at least 2 characters.');
    if (form.description.trim().length < 10) return setFormError('Description must be at least 10 characters.');
    if (!form.industryId) return setFormError('Select an industry.');
    if (!form.category.trim()) return setFormError('Category is required.');

    const payload: MarketTrendInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      industryId: form.industryId,
      category: form.category.trim(),
      status: form.status,
      origin: form.origin,
      confidence: form.confidence,
      verification: form.verification,
      sourceUrl: form.sourceUrl.trim() || undefined,
      sourceTitle: form.sourceTitle.trim() || undefined,
      competitorIds: [],
    };

    setSaving(true);
    try {
      const saved = await marketTrendsApi.create(payload);
      toast.push({ tone: 'success', title: 'Trend created', description: `${saved.data.title} was added.` });
      setCreateOpen(false);
      refetch();
    } catch (requestError) {
      setFormError(
        requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred while saving.',
      );
    } finally {
      setSaving(false);
    }
  };

  const metaData = result?.meta;
  const from = metaData && metaData.total > 0 ? (metaData.page - 1) * metaData.limit + 1 : 0;
  const to = metaData ? Math.min(metaData.page * metaData.limit, metaData.total) : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Market intelligence"
        title="Market trends"
        description="Track emerging shifts across industries, with confidence, verification and source evidence."
        actions={
          <Button size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add trend
          </Button>
        }
      />

      <Card className="p-3">
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1 sm:max-w-md">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search trends, descriptions or categories…"
                aria-label="Search trends"
                className="pl-9"
              />
            </div>
            <div className="flex items-center gap-2 sm:ml-auto">
              <div className="relative flex-1 sm:w-48 sm:flex-none">
                <ArrowUpDown
                  className="pointer-events-none absolute top-1/2 left-3 z-10 h-3.5 w-3.5 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Select
                  value={sortValue}
                  onChange={(event) => onSortChange(event.target.value)}
                  aria-label="Sort trends"
                  className="pl-8 text-xs"
                >
                  {SORT_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </Select>
              </div>
              {activeFilters.length > 0 ? (
                <Button variant="ghost" size="sm" onClick={clearAll} className="shrink-0">
                  Clear
                </Button>
              ) : null}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <Select
              value={params.get('industryId') ?? ''}
              onChange={(event) => setFilter('industryId', event.target.value)}
              aria-label="Filter by industry"
              className="text-xs"
            >
              <option value="">All industries</option>
              {meta?.industries.map((industry) => (
                <option key={industry.id} value={industry.id}>
                  {industry.name} ({industry.count})
                </option>
              ))}
            </Select>
            <Select
              value={params.get('status') ?? ''}
              onChange={(event) => setFilter('status', event.target.value)}
              aria-label="Filter by status"
              className="text-xs"
            >
              <option value="">All statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.replace('_', ' ')}
                </option>
              ))}
            </Select>
            <Select
              value={params.get('confidence') ?? ''}
              onChange={(event) => setFilter('confidence', event.target.value)}
              aria-label="Filter by confidence"
              className="text-xs"
            >
              <option value="">All confidence levels</option>
              {CONFIDENCES.map((confidence) => (
                <option key={confidence} value={confidence}>
                  {confidence}
                </option>
              ))}
            </Select>
          </div>

          {activeFilters.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="flex items-center gap-1 text-[10px] tracking-wide text-muted/60 uppercase">
                <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
                Filtered
              </span>
              {activeFilters.map((filter) => (
                <FilterChip
                  key={filter.key}
                  label={
                    filter.key === 'search'
                      ? `“${filter.value}”`
                      : filter.key === 'industryId'
                        ? meta?.industries.find((item) => item.id === filter.value)?.name ?? 'industry'
                        : `${filter.key}: ${filter.value}`
                  }
                  onRemove={() => {
                    if (filter.key === 'search') {
                      lastPushedSearch.current = '';
                      setSearchInput('');
                    }
                    setFilter(filter.key, '');
                  }}
                />
              ))}
            </div>
          ) : null}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div className="flex items-center gap-2">
            <h2 className="font-display text-sm font-semibold text-ink">All trends</h2>
            {metaData ? (
              <Badge variant="muted">
                {metaData.total} {pluralize(metaData.total, 'trend')}
              </Badge>
            ) : null}
          </div>
          {metaData && metaData.total > 0 ? (
            <p className="hidden text-[11px] text-muted sm:block">
              Showing {from}–{to} of {metaData.total}
            </p>
          ) : null}
        </div>

        {error ? (
          <ErrorState message={error.message} onRetry={refetch} />
        ) : loading ? (
          <div className="p-4 sm:p-5">
            <TableSkeleton rows={6} />
          </div>
        ) : !result || result.data.length === 0 ? (
          activeFilters.length > 0 ? (
            <EmptyState
              icon={Search}
              title="No trends match"
              description="Try a broader term or remove one of the active filters."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={TrendingUp}
              title="No market trends yet"
              description="Add your first trend to start tracking shifts across your market."
              action={
                <Button size="md" onClick={openCreate}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add trend
                </Button>
              }
            />
          )
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] tracking-[0.12em] text-muted/60 uppercase">
                    <th className="px-5 py-3 font-medium">Trend</th>
                    <th className="px-4 py-3 font-medium">Industry</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Confidence</th>
                    <th className="hidden px-4 py-3 font-medium xl:table-cell">Updated</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((trend) => (
                    <tr
                      key={trend.id}
                      className="group border-b border-line transition-colors last:border-0 hover:bg-surface-soft"
                    >
                      <td className="px-5 py-3.5">
                        <Link to={`/market-trends/${trend.id}`} className="block min-w-0">
                          <p className="truncate text-[13px] font-medium text-ink transition group-hover:text-ink">
                            {trend.title}
                          </p>
                          <p className="mt-0.5 max-w-72 truncate text-[11px] text-muted">
                            {trend.category}
                          </p>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="max-w-36">
                          <span className="min-w-0 truncate">{trend.industry.name}</span>
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={statusVariant(trend.status)}>{trend.status}</Badge>
                      </td>
                      <td className="hidden px-4 py-3.5 lg:table-cell">
                        <span className="text-[11px] text-ink-soft">{trend.confidence}</span>
                      </td>
                      <td className="hidden px-4 py-3.5 text-[11px] whitespace-nowrap text-muted xl:table-cell">
                        {formatDate(trend.lastUpdated)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/market-trends/${trend.id}`}
                            className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                          >
                            View
                          </Link>
                          <Button
                            variant="danger-ghost"
                            size="icon-sm"
                            onClick={() => setPendingDelete(trend)}
                            aria-label={`Delete ${trend.title}`}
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

            {metaData ? (
              <div className="border-t border-line px-4 py-3 sm:px-5">
                <Pagination meta={metaData} onPageChange={setPage} />
              </div>
            ) : null}
          </>
        )}
      </Card>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add market trend"
        description="Capture the signal, where it sits in the market and how confident you are."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-trend-form" loading={saving}>
              Create trend
            </Button>
          </>
        }
      >
        <form id="create-trend-form" onSubmit={(event) => void submitCreate(event)} className="space-y-4">
          {formError ? (
            <p role="alert" className="rounded-none border border-rose-500/20 bg-rose-500/[0.06] p-2.5 text-xs text-rose-100/90">
              {formError}
            </p>
          ) : null}

          <Field label="Title" htmlFor="trend-title" required>
            <Input
              id="trend-title"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="e.g. Demand for real-time competitor alerts"
              autoFocus
            />
          </Field>

          <Field label="Description" htmlFor="trend-description" required>
            <Textarea
              id="trend-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="What is changing, and what evidence supports it?"
              rows={4}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Industry" htmlFor="trend-industry" required>
              <Select
                id="trend-industry"
                value={form.industryId}
                onChange={(event) => setForm({ ...form, industryId: event.target.value })}
              >
                <option value="">Select an industry</option>
                {meta?.industries.map((industry) => (
                  <option key={industry.id} value={industry.id}>
                    {industry.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category" htmlFor="trend-category" required>
              <Input
                id="trend-category"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                placeholder="e.g. Product innovation"
              />
            </Field>
            <Field label="Status" htmlFor="trend-status">
              <Select
                id="trend-status"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Confidence" htmlFor="trend-confidence">
              <Select
                id="trend-confidence"
                value={form.confidence}
                onChange={(event) => setForm({ ...form, confidence: event.target.value })}
              >
                {CONFIDENCES.map((confidence) => (
                  <option key={confidence} value={confidence}>
                    {confidence}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Origin" htmlFor="trend-origin">
              <Select
                id="trend-origin"
                value={form.origin}
                onChange={(event) => setForm({ ...form, origin: event.target.value })}
              >
                {ORIGINS.map((origin) => (
                  <option key={origin} value={origin}>
                    {origin.replace('_', ' ')}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Verification" htmlFor="trend-verification">
              <Select
                id="trend-verification"
                value={form.verification}
                onChange={(event) => setForm({ ...form, verification: event.target.value })}
              >
                {VERIFICATIONS.map((verification) => (
                  <option key={verification} value={verification}>
                    {verification}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Source URL" htmlFor="trend-source-url" hint="Optional evidence link.">
              <Input
                id="trend-source-url"
                value={form.sourceUrl}
                onChange={(event) => setForm({ ...form, sourceUrl: event.target.value })}
                placeholder="https://…"
                inputMode="url"
              />
            </Field>
            <Field label="Source title" htmlFor="trend-source-title">
              <Input
                id="trend-source-title"
                value={form.sourceTitle}
                onChange={(event) => setForm({ ...form, sourceTitle: event.target.value })}
                placeholder="e.g. Industry report 2026"
              />
            </Field>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete trend?"
        description={
          pendingDelete
            ? `You are about to permanently delete ${pendingDelete.title}.`
            : 'This trend will be permanently deleted.'
        }
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
