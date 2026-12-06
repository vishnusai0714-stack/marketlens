import {
  ArrowUpRight,
  Check,
  Cpu,
  GitCompareArrows,
  Layers,
  MapPin,
  Minus,
  Search,
  Share2,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Avatar } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Input } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { Skeleton, TableSkeleton } from '../components/ui/skeleton';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { comparisonApi, competitorsApi } from '../lib/api';
import type { ComparisonResult, ComparisonTag, Competitor } from '../lib/types';
import { cn, hostname, initials, pluralize } from '../lib/utils';

/** Mirrors the API limit so the UI never sends an invalid selection. */
const MAX_COMPETITORS = 20;

async function fetchAllCompetitors(signal: AbortSignal): Promise<Competitor[]> {
  const first = await competitorsApi.list(
    { page: 1, limit: 50, sort: 'name', order: 'asc' },
    signal,
  );
  if (first.meta.totalPages <= 1) return first.data;

  const competitors = [...first.data];
  for (let page = 2; page <= first.meta.totalPages; page += 1) {
    const next = await competitorsApi.list({ page, limit: 50, sort: 'name', order: 'asc' }, signal);
    competitors.push(...next.data);
  }
  return competitors;
}

function parseIds(value: string | null): string[] {
  return [
    ...new Set(
      (value ?? '')
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  ];
}

function matchesSearch(competitor: Competitor, term: string): boolean {
  if (!term) return true;
  const haystack = [
    competitor.name,
    competitor.industry.name,
    competitor.location,
    ...competitor.services.map((service) => service.name),
    ...competitor.technologies.map((technology) => technology.name),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(term);
}

function SummaryStat({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
      <div className="flex items-center gap-2 text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
        <Icon className="h-3.5 w-3.5 text-brand-300/80" aria-hidden="true" />
        {label}
      </div>
      <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] text-muted">{hint}</p> : null}
    </div>
  );
}

function StickyCell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <th
      scope="row"
      className={cn(
        'sticky left-0 z-10 border-t border-white/[0.05] bg-surface px-5 py-4 text-left align-top shadow-[1px_0_0_rgba(255,255,255,0.05)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function ProfileTable({ competitors }: { competitors: Competitor[] }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-white/[0.06] px-5 py-4">
        <h2 className="font-display text-sm font-semibold text-ink">Profile comparison</h2>
        <p className="mt-1 text-xs leading-5 text-muted">
          Side-by-side details from each saved competitor profile.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table
          className="w-full border-collapse text-left"
          style={{ minWidth: 220 + competitors.length * 190 }}
          aria-label="Competitor profile comparison"
        >
          <thead>
            <tr>
              <th className="sticky left-0 z-20 w-44 min-w-44 bg-surface px-5 py-4 text-left shadow-[1px_0_0_rgba(255,255,255,0.05)]">
                <span className="text-[10px] font-medium tracking-[0.14em] text-muted/60 uppercase">
                  Profile
                </span>
              </th>
              {competitors.map((competitor) => (
                <th key={competitor.id} className="min-w-44 px-4 py-4 align-top">
                  <Link
                    to={`/competitors/${competitor.id}`}
                    className="group flex items-center gap-2.5"
                  >
                    <Avatar name={competitor.name} size="sm" />
                    <div className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-ink transition group-hover:text-brand-200">
                        {competitor.name}
                      </span>
                      <span className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                        <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{competitor.location}</span>
                      </span>
                    </div>
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <StickyCell>
                <span className="text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
                  Website
                </span>
              </StickyCell>
              {competitors.map((competitor) => (
                <td key={competitor.id} className="border-t border-white/[0.05] px-4 py-4">
                  <a
                    href={competitor.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-full items-center gap-1 text-[13px] text-brand-200 transition hover:text-brand-100"
                  >
                    <span className="truncate">{hostname(competitor.website)}</span>
                    <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                </td>
              ))}
            </tr>

            <tr>
              <StickyCell>
                <span className="text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
                  Industry
                </span>
              </StickyCell>
              {competitors.map((competitor) => (
                <td key={competitor.id} className="border-t border-white/[0.05] px-4 py-4">
                  <Badge variant="outline" className="max-w-full">
                    <span className="truncate">{competitor.industry.name}</span>
                  </Badge>
                </td>
              ))}
            </tr>

            <tr>
              <StickyCell>
                <span className="text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
                  Services
                </span>
              </StickyCell>
              {competitors.map((competitor) => (
                <td key={competitor.id} className="border-t border-white/[0.05] px-4 py-4">
                  {competitor.services.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {competitor.services.map((service) => (
                        <span
                          key={service.id}
                          className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-ink-soft"
                        >
                          {service.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted/50">No services tagged</span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <StickyCell>
                <span className="text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
                  Technologies
                </span>
              </StickyCell>
              {competitors.map((competitor) => (
                <td key={competitor.id} className="border-t border-white/[0.05] px-4 py-4">
                  {competitor.technologies.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {competitor.technologies.map((technology) => (
                        <span
                          key={technology.id}
                          className="rounded-md border border-white/[0.07] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-ink-soft"
                        >
                          {technology.name}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted/50">No technologies tagged</span>
                  )}
                </td>
              ))}
            </tr>

            <tr>
              <StickyCell>
                <span className="text-[10px] font-medium tracking-[0.12em] text-muted/70 uppercase">
                  Description
                </span>
              </StickyCell>
              {competitors.map((competitor) => (
                <td
                  key={competitor.id}
                  className="border-t border-white/[0.05] px-4 py-4 text-[12px] leading-6 text-ink-soft/90"
                >
                  {competitor.description || (
                    <span className="text-muted/50">No description provided</span>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

type MatrixFilter = 'all' | 'shared' | 'unique';

function MatrixSection({
  title,
  description,
  rows,
  competitors,
  emptyMessage,
}: {
  title: string;
  description: string;
  rows: ComparisonTag[];
  competitors: Competitor[];
  emptyMessage: string;
}) {
  const [filter, setFilter] = useState<MatrixFilter>('all');
  const competitorById = useMemo(
    () => new Map(competitors.map((competitor) => [competitor.id, competitor])),
    [competitors],
  );

  const sharedCount = rows.filter((row) => row.shared).length;
  const uniqueCount = rows.length - sharedCount;
  const visibleRows =
    filter === 'all'
      ? rows
      : rows.filter((row) => (filter === 'shared' ? row.shared : !row.shared));

  const filterOptions: { value: MatrixFilter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: rows.length },
    { value: 'shared', label: 'Shared', count: sharedCount },
    { value: 'unique', label: 'Unique', count: uniqueCount },
  ];

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-ink">{title}</h2>
          <p className="mt-1 max-w-2xl text-xs leading-5 text-muted">{description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[10px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded bg-brand-400/10 text-brand-300">
                <Check className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              Offered
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="grid h-4 w-4 place-items-center rounded bg-white/[0.03] text-muted/50">
                <Minus className="h-2.5 w-2.5" aria-hidden="true" />
              </span>
              Not offered
            </span>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-0.5 self-start rounded-lg border border-white/[0.08] bg-white/[0.025] p-0.5"
          role="group"
          aria-label={`Filter ${title.toLowerCase()}`}
        >
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFilter(option.value)}
              aria-pressed={filter === option.value}
              aria-label={`${option.label} (${option.count})`}
              className={cn(
                'rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                filter === option.value
                  ? 'bg-white/[0.09] text-ink'
                  : 'text-muted hover:text-ink-soft',
              )}
            >
              {option.label}
              <span className="ml-1 text-[10px] text-muted/70">{option.count}</span>
            </button>
          ))}
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <p className="px-5 py-10 text-center text-sm text-muted">{emptyMessage}</p>
      ) : (
        <div className="overflow-x-auto">
          <table
            className="w-full border-collapse text-left"
            style={{ minWidth: 220 + competitors.length * 150 }}
            aria-label={title}
          >
            <thead>
              <tr>
                <th className="sticky left-0 z-20 w-44 min-w-44 bg-surface px-5 py-3 text-left shadow-[1px_0_0_rgba(255,255,255,0.05)]">
                  <span className="text-[10px] font-medium tracking-[0.14em] text-muted/60 uppercase">
                    {title}
                  </span>
                </th>
                {competitors.map((competitor) => (
                  <th key={competitor.id} className="min-w-36 px-3 py-3 align-top">
                    <Link
                      to={`/competitors/${competitor.id}`}
                      className="flex items-center gap-2 transition hover:text-brand-200"
                      title={competitor.name}
                    >
                      <Avatar name={competitor.name} size="sm" />
                      <span className="min-w-0 truncate text-[12px] font-medium text-ink">
                        {competitor.name}
                      </span>
                    </Link>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                const uniqueOwner = row.uniqueTo ? competitorById.get(row.uniqueTo) : undefined;
                return (
                  <tr key={row.id} className="transition-colors hover:bg-white/[0.012]">
                    <StickyCell className="py-3">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                        <span className="text-[12px] font-medium text-ink">{row.name}</span>
                        {row.shared ? (
                          <Badge variant="brand">Shared</Badge>
                        ) : (
                          <Badge variant="outline" className="max-w-44">
                            <span className="truncate">
                              Unique{uniqueOwner ? ` · ${uniqueOwner.name}` : ''}
                            </span>
                          </Badge>
                        )}
                      </div>
                    </StickyCell>
                    {competitors.map((competitor) => {
                      const offered = row.competitorIds.includes(competitor.id);
                      return (
                        <td
                          key={competitor.id}
                          className="border-t border-white/[0.04] px-3 py-3 text-center"
                        >
                          {offered ? (
                            <span
                              className="inline-grid h-6 w-6 place-items-center rounded-md bg-brand-400/10 text-brand-300"
                              title="Offered"
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="sr-only">
                                {competitor.name} offers {row.name}
                              </span>
                            </span>
                          ) : (
                            <span
                              className="inline-grid h-6 w-6 place-items-center rounded-md bg-white/[0.02] text-muted/35"
                              title="Not offered"
                            >
                              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="sr-only">
                                {competitor.name} does not offer {row.name}
                              </span>
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-white/[0.05] px-5 py-3 text-[10px] text-muted/70">
        <span>
          {rows.length} distinct {title.toLowerCase()}
        </span>
        <span className="inline-flex items-center gap-1">
          <Share2 className="h-3 w-3" aria-hidden="true" />
          {sharedCount} shared across competitors
        </span>
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3" aria-hidden="true" />
          {uniqueCount} unique to one competitor
        </span>
      </div>
    </Card>
  );
}

export function ComparisonPage() {
  useDocumentTitle('Compare');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState('');

  // Selection lives in local state so rapid clicks never read a stale URL,
  // then mirrors into the URL so the comparison remains shareable.
  const [selectedIds, setSelectedIds] = useState<string[]>(() => parseIds(params.get('ids')));
  const lastPushedIds = useRef(selectedIds.join(','));
  const selectedKey = selectedIds.join(',');

  useEffect(() => {
    const fromUrl = parseIds(params.get('ids'));
    const fromUrlKey = fromUrl.join(',');
    if (fromUrlKey === lastPushedIds.current) return;

    lastPushedIds.current = fromUrlKey;
    setSelectedIds(fromUrl);
  }, [params]);

  const setSelected = (ids: string[]) => {
    setSelectedIds(ids);
    lastPushedIds.current = ids.join(',');
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (ids.length > 0) next.set('ids', ids.join(','));
        else next.delete('ids');
        return next;
      },
      { replace: true },
    );
  };

  const toggle = (id: string) => {
    setSelected(
      selectedIds.includes(id)
        ? selectedIds.filter((selectedId) => selectedId !== id)
        : [...selectedIds, id],
    );
  };

  const {
    data: competitors,
    loading: competitorsLoading,
    error: competitorsError,
    refetch: refetchCompetitors,
  } = useApiQuery<Competitor[]>(fetchAllCompetitors, []);

  const {
    data: comparison,
    loading: comparisonLoading,
    error: comparisonError,
    refetch: refetchComparison,
  } = useApiQuery<ComparisonResult | null>(
    (signal) =>
      selectedIds.length === 0 ? Promise.resolve(null) : comparisonApi.get(selectedIds, signal),
    [selectedKey],
  );

  const competitorById = useMemo(
    () => new Map((competitors ?? []).map((competitor) => [competitor.id, competitor])),
    [competitors],
  );

  const searchTerm = search.trim().toLowerCase();
  const visibleCompetitors = (competitors ?? []).filter((competitor) =>
    matchesSearch(competitor, searchTerm),
  );
  const selectionFull = selectedIds.length >= MAX_COMPETITORS;
  const canClear = selectedIds.length > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Benchmarking"
        title="Service comparison"
        description="Select saved competitors to compare their services, technologies and positioning side by side."
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-white/[0.06] px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-sm font-semibold text-ink">Select competitors</h2>
              <Badge variant={selectedIds.length > 0 ? 'brand' : 'muted'}>
                {selectedIds.length} selected
              </Badge>
            </div>
            <p className="mt-1 text-xs leading-5 text-muted">
              Search and pick up to {MAX_COMPETITORS} competitors. Your selection is stored in the
              URL so it can be shared.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelected([])}
            disabled={!canClear}
            className="self-start"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all
          </Button>
        </div>

        <div className="space-y-3 p-4 sm:p-5">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search competitors, industries, services or technologies…"
              aria-label="Search competitors to compare"
              className="pl-9"
            />
          </div>

          {selectedIds.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedIds.map((id) => {
                const competitor =
                  competitorById.get(id) ??
                  comparison?.competitors.find((selected) => selected.id === id);
                return (
                  <span
                    key={id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-brand-400/20 bg-brand-400/[0.07] py-0.5 pr-0.5 pl-1.5 text-[11px] text-brand-100"
                  >
                    <span className="grid h-5 w-5 place-items-center rounded bg-brand-400/15 font-display text-[9px] font-semibold text-brand-200">
                      {competitor ? initials(competitor.name) : '??'}
                    </span>
                    <span className="max-w-40 truncate">
                      {competitor ? competitor.name : 'Missing competitor'}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggle(id)}
                      className="rounded p-0.5 text-brand-200/70 transition hover:bg-white/10 hover:text-brand-100"
                      aria-label={`Remove ${competitor?.name ?? 'competitor'} from comparison`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                );
              })}
            </div>
          ) : null}

          {competitorsError ? (
            <ErrorState message={competitorsError.message} onRetry={refetchCompetitors} />
          ) : competitorsLoading ? (
            <TableSkeleton rows={4} />
          ) : visibleCompetitors.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm font-medium text-ink">No competitors match “{search.trim()}”</p>
              <p className="mt-1 text-xs text-muted">
                Try a different name, industry, service or technology.
              </p>
              <Button variant="ghost" size="sm" className="mt-3" onClick={() => setSearch('')}>
                Clear search
              </Button>
            </div>
          ) : (
            <>
              <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2 xl:grid-cols-3">
                {visibleCompetitors.map((competitor) => {
                  const selected = selectedIds.includes(competitor.id);
                  const disabled = !selected && selectionFull;

                  return (
                    <button
                      key={competitor.id}
                      type="button"
                      onClick={() => toggle(competitor.id)}
                      disabled={disabled}
                      aria-pressed={selected}
                      className={cn(
                        'flex items-center gap-3 rounded-xl border p-3 text-left transition-all duration-200',
                        selected
                          ? 'border-brand-400/30 bg-brand-400/[0.07]'
                          : 'border-white/[0.06] bg-white/[0.015] hover:border-white/[0.12] hover:bg-white/[0.035]',
                        disabled && 'cursor-not-allowed opacity-45',
                      )}
                    >
                      <Avatar name={competitor.name} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">
                          {competitor.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-muted">
                          {competitor.industry.name} · {competitor.services.length}{' '}
                          {pluralize(competitor.services.length, 'service')}
                        </span>
                      </span>
                      <span
                        className={cn(
                          'grid h-5 w-5 shrink-0 place-items-center rounded-md border transition-colors',
                          selected
                            ? 'border-brand-400 bg-brand-400 text-[#03130f]'
                            : 'border-white/15 bg-white/[0.02] text-transparent',
                        )}
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-muted/60">
                {selectionFull
                  ? `Selection limit reached (${MAX_COMPETITORS}). Remove one to choose another.`
                  : `Showing ${visibleCompetitors.length} of ${competitors?.length ?? 0} saved competitors`}
              </p>
            </>
          )}
        </div>
      </Card>

      {selectedIds.length === 0 ? (
        <Card>
          <EmptyState
            icon={GitCompareArrows}
            title="No competitors selected"
            description="Pick two or more competitors above to reveal shared services, unique capabilities and technology differences."
          />
        </Card>
      ) : comparisonError ? (
        <Card className="pb-6">
          <ErrorState
            title="Unable to build comparison"
            message={comparisonError.message}
            onRetry={refetchComparison}
          />
          <div className="flex justify-center">
            <Button variant="secondary" size="sm" onClick={() => setSelected([])}>
              Clear selection
            </Button>
          </div>
        </Card>
      ) : comparisonLoading || !comparison ? (
        <div className="space-y-4" aria-label="Loading comparison" role="status">
          <Card className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="space-y-2 rounded-xl border border-white/[0.06] p-3.5">
                <Skeleton className="h-2.5 w-20" />
                <Skeleton className="h-7 w-12" />
                <Skeleton className="h-2.5 w-24" />
              </div>
            ))}
          </Card>
          <Card className="p-5">
            <TableSkeleton rows={5} />
          </Card>
        </div>
      ) : (
        <>
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <SummaryStat
                icon={Users}
                label="Competitors"
                value={comparison.summary.competitorCount}
                hint={
                  comparison.summary.commonIndustries.length > 0
                    ? comparison.summary.commonIndustries
                        .map((industry) => industry.name)
                        .join(', ')
                    : 'Different industries'
                }
              />
              <SummaryStat
                icon={Layers}
                label="Shared services"
                value={comparison.summary.sharedServiceCount}
                hint={`${comparison.summary.uniqueServiceCount} unique ${pluralize(
                  comparison.summary.uniqueServiceCount,
                  'service',
                )}`}
              />
              <SummaryStat
                icon={Cpu}
                label="Shared technologies"
                value={comparison.summary.sharedTechnologyCount}
                hint={`${comparison.summary.uniqueTechnologyCount} unique ${pluralize(
                  comparison.summary.uniqueTechnologyCount,
                  'technology',
                  'technologies',
                )}`}
              />
              <SummaryStat
                icon={Share2}
                label="Common industries"
                value={comparison.summary.commonIndustries.length}
                hint={
                  comparison.summary.commonIndustries.length > 0
                    ? comparison.summary.commonIndustries
                        .map((industry) => industry.name)
                        .join(', ')
                    : 'No industry overlap'
                }
              />
            </div>
          </Card>

          {comparison.competitors.length === 1 ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-brand-400/15 bg-brand-400/[0.05] px-4 py-3 text-xs leading-5 text-brand-100/80">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" aria-hidden="true" />
              <p>
                Comparing one competitor. Add another to see which services and technologies are
                shared versus unique.
              </p>
            </div>
          ) : null}

          <ProfileTable competitors={comparison.competitors} />

          <MatrixSection
            title="Services"
            description="Every distinct service offered by the selected competitors. Shared services are offered by more than one; unique services belong to a single competitor."
            rows={comparison.services}
            competitors={comparison.competitors}
            emptyMessage="None of the selected competitors have services tagged yet."
          />

          <MatrixSection
            title="Technologies"
            description="Shared technologies appear across multiple competitors, while unique technologies reveal individual stacks and potential differentiators."
            rows={comparison.technologies}
            competitors={comparison.competitors}
            emptyMessage="None of the selected competitors have technologies tagged yet."
          />
        </>
      )}
    </div>
  );
}
