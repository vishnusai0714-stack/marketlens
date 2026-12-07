import { ArrowUpDown, Lightbulb, Plus, Search, SlidersHorizontal, Trash2, X } from 'lucide-react';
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
import { ApiError, metaApi, opportunitiesApi } from '../lib/api';
import type {
  MetaResponse,
  Opportunity,
  OpportunityInput,
  OpportunityListResponse,
  OpportunityQuery,
} from '../lib/types';
import { formatDate, pluralize } from '../lib/utils';

const STATUSES = [
  'IDENTIFIED',
  'UNDER_EVALUATION',
  'VALIDATED',
  'IN_PROGRESS',
  'CAPTURED',
  'REJECTED',
] as const;
const CONFIDENCES = ['LOW', 'MEDIUM', 'HIGH'] as const;

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest first' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'score:desc', label: 'Highest score' },
  { value: 'score:asc', label: 'Lowest score' },
  { value: 'title:asc', label: 'Title A–Z' },
] as const;

function scoreVariant(score: number) {
  if (score >= 70) return 'brand' as const;
  if (score >= 40) return 'outline' as const;
  return 'muted' as const;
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
  marketProblem: string;
  proposedOpportunity: string;
  industryId: string;
  status: string;
  confidence: string;
}

const EMPTY_FORM: CreateFormState = {
  title: '',
  description: '',
  marketProblem: '',
  proposedOpportunity: '',
  industryId: '',
  status: 'IDENTIFIED',
  confidence: 'MEDIUM',
};

export function OpportunitiesPage() {
  useDocumentTitle('Opportunities');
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

  const query = useMemo<OpportunityQuery>(
    () => ({
      search: params.get('search') || undefined,
      industryId: params.get('industryId') || undefined,
      status: params.get('status') || undefined,
      confidence: params.get('confidence') || undefined,
      sort: (params.get('sort') as OpportunityQuery['sort']) || 'createdAt',
      order: (params.get('order') as OpportunityQuery['order']) || 'desc',
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: 10,
    }),
    [params],
  );

  const queryKey = params.toString();
  const { data: result, loading, error, refetch } = useApiQuery<OpportunityListResponse>(
    (signal) => opportunitiesApi.list(query, signal),
    [queryKey],
  );
  const { data: meta } = useApiQuery<MetaResponse>((signal) => metaApi.get(signal), []);

  const [pendingDelete, setPendingDelete] = useState<Opportunity | null>(null);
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
        next.set('sort', sort ?? 'createdAt');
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
      await opportunitiesApi.remove(pendingDelete.id);
      toast.push({ tone: 'success', title: 'Opportunity deleted', description: `${pendingDelete.title} was removed.` });
      setPendingDelete(null);
      const currentPage = query.page ?? 1;
      if (result && result.data.length === 1 && currentPage > 1) setPage(currentPage - 1);
      else refetch();
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete opportunity',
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
    if (form.marketProblem.trim().length < 10) return setFormError('Market problem must be at least 10 characters.');
    if (form.proposedOpportunity.trim().length < 10)
      return setFormError('Proposed opportunity must be at least 10 characters.');
    if (!form.industryId) return setFormError('Select an industry.');

    const payload: OpportunityInput = {
      title: form.title.trim(),
      description: form.description.trim(),
      marketProblem: form.marketProblem.trim(),
      proposedOpportunity: form.proposedOpportunity.trim(),
      industryId: form.industryId,
      status: form.status,
      confidence: form.confidence,
      competitorIds: [],
    };

    setSaving(true);
    try {
      const saved = await opportunitiesApi.create(payload);
      toast.push({ tone: 'success', title: 'Opportunity created', description: `${saved.data.title} was registered.` });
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
        title="Opportunity register"
        description="Log market problems and proposed opportunities, then score them with a transparent, deterministic model."
        actions={
          <Button size="md" onClick={openCreate}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Register opportunity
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
                placeholder="Search opportunities…"
                aria-label="Search opportunities"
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
                  aria-label="Sort opportunities"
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
                  {industry.name}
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
            <h2 className="font-display text-sm font-semibold text-ink">All opportunities</h2>
            {metaData ? (
              <Badge variant="muted">
                {metaData.total} {pluralize(metaData.total, 'opportunity', 'opportunities')}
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
              title="No opportunities match"
              description="Try a broader term or remove one of the active filters."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Lightbulb}
              title="No opportunities yet"
              description="Register a market problem and proposed opportunity to start building your pipeline."
              action={
                <Button size="md" onClick={openCreate}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Register opportunity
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
                    <th className="px-5 py-3 font-medium">Opportunity</th>
                    <th className="px-4 py-3 font-medium">Industry</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Score</th>
                    <th className="hidden px-4 py-3 font-medium xl:table-cell">Created</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((opportunity) => (
                    <tr
                      key={opportunity.id}
                      className="group border-b border-line transition-colors last:border-0 hover:bg-surface-soft"
                    >
                      <td className="px-5 py-3.5">
                        <Link to={`/opportunities/${opportunity.id}`} className="block min-w-0">
                          <p className="truncate text-[13px] font-medium text-ink transition group-hover:text-ink">
                            {opportunity.title}
                          </p>
                          <p className="mt-0.5 max-w-80 truncate text-[11px] text-muted">
                            {opportunity.marketProblem}
                          </p>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="max-w-36">
                          <span className="min-w-0 truncate">{opportunity.industry.name}</span>
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline">{opportunity.status.replace('_', ' ')}</Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant={scoreVariant(opportunity.score)}>{opportunity.score}</Badge>
                      </td>
                      <td className="hidden px-4 py-3.5 text-[11px] whitespace-nowrap text-muted xl:table-cell">
                        {formatDate(opportunity.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link
                            to={`/opportunities/${opportunity.id}`}
                            className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                          >
                            View
                          </Link>
                          <Button
                            variant="danger-ghost"
                            size="icon-sm"
                            onClick={() => setPendingDelete(opportunity)}
                            aria-label={`Delete ${opportunity.title}`}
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
        title="Register opportunity"
        description="Describe the market problem and the opportunity it creates."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-opportunity-form" loading={saving}>
              Create opportunity
            </Button>
          </>
        }
      >
        <form
          id="create-opportunity-form"
          onSubmit={(event) => void submitCreate(event)}
          className="space-y-4"
        >
          {formError ? (
            <p role="alert" className="rounded-none border border-rose-500/20 bg-rose-500/[0.06] p-2.5 text-xs text-rose-100/90">
              {formError}
            </p>
          ) : null}

          <Field label="Title" htmlFor="opportunity-title" required>
            <Input
              id="opportunity-title"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              placeholder="e.g. Self-serve competitive benchmarking for SMBs"
              autoFocus
            />
          </Field>

          <Field label="Description" htmlFor="opportunity-description" required>
            <Textarea
              id="opportunity-description"
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Summarise the opportunity and why now."
              rows={3}
            />
          </Field>

          <Field label="Market problem" htmlFor="opportunity-problem" required>
            <Textarea
              id="opportunity-problem"
              value={form.marketProblem}
              onChange={(event) => setForm({ ...form, marketProblem: event.target.value })}
              placeholder="What pain does the market experience today?"
              rows={3}
            />
          </Field>

          <Field label="Proposed opportunity" htmlFor="opportunity-proposal" required>
            <Textarea
              id="opportunity-proposal"
              value={form.proposedOpportunity}
              onChange={(event) => setForm({ ...form, proposedOpportunity: event.target.value })}
              placeholder="What would you build or offer to address it?"
              rows={3}
            />
          </Field>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Industry" htmlFor="opportunity-industry" required>
              <Select
                id="opportunity-industry"
                value={form.industryId}
                onChange={(event) => setForm({ ...form, industryId: event.target.value })}
              >
                <option value="">Select</option>
                {meta?.industries.map((industry) => (
                  <option key={industry.id} value={industry.id}>
                    {industry.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status" htmlFor="opportunity-status">
              <Select
                id="opportunity-status"
                value={form.status}
                onChange={(event) => setForm({ ...form, status: event.target.value })}
              >
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replace('_', ' ')}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Confidence" htmlFor="opportunity-confidence">
              <Select
                id="opportunity-confidence"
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
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete opportunity?"
        description={
          pendingDelete
            ? `You are about to permanently delete ${pendingDelete.title}.`
            : 'This opportunity will be permanently deleted.'
        }
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
