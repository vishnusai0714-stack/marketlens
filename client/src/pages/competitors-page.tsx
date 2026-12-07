import {
  ArrowUpDown,
  Building2,
  Eye,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/ui/avatar';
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
import { ApiError, competitorsApi, metaApi } from '../lib/api';
import type { Competitor, CompetitorListResponse, CompetitorQuery, MetaResponse, TagRef } from '../lib/types';
import { cn, formatDate, hostname, pluralize } from '../lib/utils';

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Newest added' },
  { value: 'updatedAt:desc', label: 'Recently updated' },
  { value: 'name:asc', label: 'Name A–Z' },
  { value: 'name:desc', label: 'Name Z–A' },
] as const;

function tagPills(items: TagRef[], max = 1) {
  if (items.length === 0) return <span className="text-[11px] text-muted/40">—</span>;

  return (
    <div className="flex flex-nowrap items-center gap-1 overflow-hidden">
      {items.slice(0, max).map((item) => (
        <span
          key={item.id}
          className="inline-block max-w-28 shrink-0 truncate rounded-md border border-line bg-surface-soft px-1.5 py-0.5 align-middle text-[10px] text-ink-soft"
        >
          {item.name}
        </span>
      ))}
      {items.length > max ? (
        <span className="shrink-0 rounded-md border border-line px-1.5 py-0.5 text-[10px] text-muted">
          +{items.length - max}
        </span>
      ) : null}
    </div>
  );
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

export function CompetitorsPage() {
  useDocumentTitle('Competitors');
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

  const query = useMemo<CompetitorQuery>(
    () => ({
      search: params.get('search') || undefined,
      industry: params.get('industry') || undefined,
      service: params.get('service') || undefined,
      technology: params.get('technology') || undefined,
      sort: (params.get('sort') as CompetitorQuery['sort']) || 'createdAt',
      order: (params.get('order') as CompetitorQuery['order']) || 'desc',
      page: Math.max(1, Number(params.get('page')) || 1),
      limit: 10,
    }),
    [params],
  );

  const queryKey = params.toString();
  const {
    data: result,
    loading,
    error,
    refetch,
  } = useApiQuery<CompetitorListResponse>(
    (signal) => competitorsApi.list(query, signal),
    [queryKey],
  );

  const { data: meta } = useApiQuery<MetaResponse>((signal) => metaApi.get(signal), []);

  const [pendingDelete, setPendingDelete] = useState<Competitor | null>(null);
  const [deleting, setDeleting] = useState(false);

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
    { key: 'industry', value: params.get('industry') },
    { key: 'service', value: params.get('service') },
    { key: 'technology', value: params.get('technology') },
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
      await competitorsApi.remove(pendingDelete.id);
      toast.push({
        tone: 'success',
        title: 'Competitor deleted',
        description: `${pendingDelete.name} and its service links were removed.`,
      });
      setPendingDelete(null);

      const currentPage = query.page ?? 1;
      if (result && result.data.length === 1 && currentPage > 1) {
        setPage(currentPage - 1);
      } else {
        refetch();
      }
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete competitor',
        description:
          requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const metaData = result?.meta;
  const from = metaData && metaData.total > 0 ? (metaData.page - 1) * metaData.limit + 1 : 0;
  const to = metaData ? Math.min(metaData.page * metaData.limit, metaData.total) : 0;
  const filterOptions = {
    industries: meta?.industries.filter((item) => item.count > 0) ?? [],
    services: meta?.services.filter((item) => item.count > 0) ?? [],
    technologies: meta?.technologies.filter((item) => item.count > 0) ?? [],
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Competitor intelligence"
        title="Competitor profiles"
        description="Build a structured view of the companies shaping your market — their services, technologies and positioning."
        actions={
          <Link to="/competitors/new" className={buttonStyles({ size: 'md' })}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add competitor
          </Link>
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
                placeholder="Search company, industry, service or technology…"
                aria-label="Search competitors"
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
                  aria-label="Sort competitors"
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
              value={params.get('industry') ?? ''}
              onChange={(event) => setFilter('industry', event.target.value)}
              aria-label="Filter by industry"
              className="text-xs"
            >
              <option value="">All industries</option>
              {filterOptions.industries.map((industry) => (
                <option key={industry.id} value={industry.name}>
                  {industry.name} ({industry.count})
                </option>
              ))}
            </Select>

            <Select
              value={params.get('service') ?? ''}
              onChange={(event) => setFilter('service', event.target.value)}
              aria-label="Filter by service"
              className="text-xs"
            >
              <option value="">All services</option>
              {filterOptions.services.map((service) => (
                <option key={service.id} value={service.name}>
                  {service.name} ({service.count})
                </option>
              ))}
            </Select>

            <Select
              value={params.get('technology') ?? ''}
              onChange={(event) => setFilter('technology', event.target.value)}
              aria-label="Filter by technology"
              className="text-xs"
            >
              <option value="">All technologies</option>
              {filterOptions.technologies.map((technology) => (
                <option key={technology.id} value={technology.name}>
                  {technology.name} ({technology.count})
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
            <h2 className="font-display text-sm font-semibold text-ink">All competitors</h2>
            {metaData ? (
              <Badge variant="muted">
                {metaData.total} {pluralize(metaData.total, 'profile')}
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
              title="No competitors match"
              description="Try a broader term or remove one of the active filters to see more results."
              action={
                <Button variant="secondary" onClick={clearAll}>
                  Clear filters
                </Button>
              }
            />
          ) : (
            <EmptyState
              icon={Building2}
              title="No competitors yet"
              description="Add your first competitor profile to start benchmarking services, technologies and market position."
              action={
                <Link to="/competitors/new" className={buttonStyles({ size: 'md' })}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add competitor
                </Link>
              }
            />
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-line text-[10px] tracking-[0.12em] text-muted/60 uppercase">
                    <th className="px-5 py-3 font-medium">Company</th>
                    <th className="px-4 py-3 font-medium">Industry</th>
                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Services</th>
                    <th className="hidden px-4 py-3 font-medium xl:table-cell">Technologies</th>
                    <th className="hidden px-4 py-3 font-medium 2xl:table-cell">Added</th>
                    <th className="px-5 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.map((competitor) => (
                    <tr
                      key={competitor.id}
                      className="group border-b border-line transition-colors last:border-0 hover:bg-surface-soft"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/competitors/${competitor.id}`}
                          className="flex min-w-0 items-center gap-3"
                        >
                          <Avatar name={competitor.name} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-medium text-ink transition group-hover:text-ink">
                              {competitor.name}
                            </p>
                            <p className="mt-0.5 flex max-w-64 items-center gap-1.5 truncate text-[11px] text-muted">
                              <span>{hostname(competitor.website)}</span>
                              <span className="text-muted/30">·</span>
                              <span className="truncate">{competitor.location}</span>
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="outline" className="max-w-36">
                          <span className="min-w-0 truncate">{competitor.industry.name}</span>
                        </Badge>
                      </td>
                      <td className="hidden px-4 py-3.5 lg:table-cell">
                        {tagPills(competitor.services)}
                      </td>
                      <td className="hidden px-4 py-3.5 xl:table-cell">
                        {tagPills(competitor.technologies)}
                      </td>
                      <td className="hidden px-4 py-3.5 text-[11px] whitespace-nowrap text-muted 2xl:table-cell">
                        {formatDate(competitor.createdAt)}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-0.5">
                          <Link
                            to={`/competitors/${competitor.id}`}
                            className={buttonStyles({ variant: 'ghost', size: 'icon-sm' })}
                            aria-label={`View ${competitor.name}`}
                            title="View profile"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>
                          <Link
                            to={`/competitors/${competitor.id}/edit`}
                            className={buttonStyles({ variant: 'ghost', size: 'icon-sm' })}
                            aria-label={`Edit ${competitor.name}`}
                            title="Edit profile"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(competitor)}
                            className={cn(
                              buttonStyles({ variant: 'danger-ghost', size: 'icon-sm' }),
                              'border-transparent',
                            )}
                            aria-label={`Delete ${competitor.name}`}
                            title="Delete profile"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="space-y-3 p-3 md:hidden">
              {result.data.map((competitor) => (
                <div
                  key={competitor.id}
                  className="rounded-none border border-line bg-surface-soft p-4"
                >
                  <div className="flex items-start gap-3">
                    <Avatar name={competitor.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/competitors/${competitor.id}`}
                        className="block truncate text-[13px] font-medium text-ink"
                      >
                        {competitor.name}
                      </Link>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {hostname(competitor.website)}
                      </p>
                      <p className="mt-1 truncate text-[11px] text-muted/70">
                        {competitor.location}
                      </p>
                    </div>
                    <Badge variant="outline" className="max-w-28">
                      <span className="min-w-0 truncate">{competitor.industry.name}</span>
                    </Badge>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-3">
                    {competitor.services.length > 0 ? (
                      competitor.services.slice(0, 3).map((service) => (
                        <span
                          key={service.id}
                          className="rounded-md border border-line bg-surface-soft px-1.5 py-0.5 text-[10px] text-ink-soft"
                        >
                          {service.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-muted/50">No services tagged</span>
                    )}
                    {competitor.services.length > 3 ? (
                      <span className="px-1 text-[10px] text-muted">
                        +{competitor.services.length - 3}
                      </span>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[10px] text-muted/60">
                      Added {formatDate(competitor.createdAt)}
                    </span>
                    <div className="flex gap-1">
                      <Link
                        to={`/competitors/${competitor.id}`}
                        className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                      >
                        View
                      </Link>
                      <Link
                        to={`/competitors/${competitor.id}/edit`}
                        className={buttonStyles({ variant: 'ghost', size: 'icon-sm' })}
                        aria-label={`Edit ${competitor.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(competitor)}
                        className={buttonStyles({ variant: 'danger-ghost', size: 'icon-sm' })}
                        aria-label={`Delete ${competitor.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {metaData ? (
              <div className="border-t border-line px-4 py-3 sm:px-5">
                <Pagination meta={metaData} onPageChange={setPage} />
              </div>
            ) : null}
          </>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete competitor?"
        warning="This action cannot be undone. All stored profile data and service relationships for this competitor will be removed."
        description={
          pendingDelete
            ? `You are about to permanently delete ${pendingDelete.name}.`
            : 'This competitor will be permanently deleted.'
        }
        busy={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </div>
  );
}
