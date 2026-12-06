import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Cpu,
  Layers3,
  Plus,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { IndustryChart } from '../components/dashboard/industry-chart';
import { Avatar } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { buttonStyles } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { PageHeader } from '../components/ui/page-header';
import { Skeleton } from '../components/ui/skeleton';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { statsApi } from '../lib/api';
import type { DashboardStats } from '../lib/types';
import { formatDate, hostname, pluralize } from '../lib/utils';

const STAT_CARDS: {
  key: keyof DashboardStats['totals'];
  label: string;
  icon: LucideIcon;
  iconClass: string;
  glowClass: string;
}[] = [
  {
    key: 'competitors',
    label: 'Competitors tracked',
    icon: Building2,
    iconClass: 'text-brand-300 bg-brand-400/10 border-brand-400/20',
    glowClass: 'bg-brand-400/10',
  },
  {
    key: 'industries',
    label: 'Industries mapped',
    icon: Layers3,
    iconClass: 'text-sky-300 bg-sky-400/10 border-sky-400/20',
    glowClass: 'bg-sky-400/10',
  },
  {
    key: 'services',
    label: 'Services catalogued',
    icon: Workflow,
    iconClass: 'text-violet-300 bg-violet-400/10 border-violet-400/20',
    glowClass: 'bg-violet-400/10',
  },
  {
    key: 'technologies',
    label: 'Technologies tracked',
    icon: Cpu,
    iconClass: 'text-amber-300 bg-amber-400/10 border-amber-400/20',
    glowClass: 'bg-amber-400/10',
  },
];

function today(): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="mt-4 h-8 w-16" />
            <Skeleton className="mt-3 h-3 w-32" />
          </Card>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
        <Card className="p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-6 h-64 w-full" />
        </Card>
        <Card className="p-5">
          <Skeleton className="h-4 w-32" />
          <div className="mt-6 space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Onboarding() {
  const steps = [
    'Create a competitor profile with its website and services.',
    'Tag the technologies they use to expose positioning gaps.',
    'Compare services side by side as the workspace grows.',
  ];

  return (
    <Card className="relative overflow-hidden">
      <div className="surface-grid absolute inset-0 opacity-40" aria-hidden="true" />
      <div className="relative flex flex-col gap-6 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-brand-400/20 bg-brand-400/[0.07] px-3 py-1 text-[11px] font-medium text-brand-200">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Your workspace is ready
          </div>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
            Start mapping your market
          </h2>
          <p className="mt-2 text-sm leading-6 text-muted">
            MarketLens turns scattered competitor research into a structured intelligence layer. Add
            your first profile to unlock the dashboard.
          </p>
          <ol className="mt-5 space-y-2.5">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-2.5 text-xs leading-5 text-ink-soft">
                <span className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border border-brand-400/25 bg-brand-400/10 text-[9px] font-semibold text-brand-300">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </div>
        <Link to="/competitors/new" className={buttonStyles({ size: 'lg', className: 'self-start' })}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add your first competitor
        </Link>
      </div>
    </Card>
  );
}

export function DashboardPage() {
  useDocumentTitle('Dashboard');
  const { data: stats, loading, error, refetch } = useApiQuery<DashboardStats>(
    (signal) => statsApi.get(signal),
    [],
  );

  const maxServiceCount = stats?.topServices[0]?.count ?? 1;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Intelligence overview"
        title="The market, in focus."
        description="A live view of the competitors, capabilities and categories you track across the workspace."
        actions={
          <>
            <span className="hidden items-center rounded-lg border border-white/[0.07] bg-white/[0.025] px-3 py-2 text-[11px] text-muted sm:inline-flex">
              {today()}
            </span>
            <Link to="/competitors/new" className={buttonStyles({ size: 'md' })}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add competitor
            </Link>
          </>
        }
      />

      {error ? (
        <Card>
          <ErrorState message={error.message} onRetry={refetch} />
        </Card>
      ) : loading || !stats ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {STAT_CARDS.map((card) => {
              const value = stats.totals[card.key];
              const notes: Record<keyof DashboardStats['totals'], string> = {
                competitors: `Across ${stats.totals.industries} ${pluralize(stats.totals.industries, 'industry', 'industries')}`,
                industries: 'Market segments represented',
                services: 'Distinct offerings in the catalog',
                technologies: 'Platforms and tools observed',
              };

              return (
                <Card key={card.key} className="group relative overflow-hidden p-5">
                  <div
                    className={`absolute -top-8 -right-8 h-24 w-24 rounded-full blur-2xl transition-opacity group-hover:opacity-100 ${card.glowClass} opacity-60`}
                    aria-hidden="true"
                  />
                  <div className="relative flex items-start justify-between">
                    <p className="text-xs font-medium text-muted">{card.label}</p>
                    <span
                      className={`grid h-8 w-8 place-items-center rounded-lg border ${card.iconClass}`}
                    >
                      <card.icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
                    </span>
                  </div>
                  <p className="relative mt-3 font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                    {value}
                  </p>
                  <p className="relative mt-2.5 text-[11px] text-muted/80">{notes[card.key]}</p>
                </Card>
              );
            })}
          </div>

          {stats.totals.competitors === 0 ? (
            <Onboarding />
          ) : (
            <>
              <div className="grid gap-5 xl:grid-cols-[1.65fr_1fr]">
                <Card>
                  <CardHeader
                    title="Competitor density"
                    description="Tracked competitors grouped by industry."
                    action={<Badge variant="outline">Top {Math.min(stats.byIndustry.length, 6)}</Badge>}
                  />
                  <CardContent className="pt-4">
                    <IndustryChart data={stats.byIndustry} />
                  </CardContent>
                </Card>

                <Card className="flex flex-col">
                  <CardHeader
                    title="Capability coverage"
                    description="Services appearing most often across profiles."
                  />
                  <CardContent className="flex flex-1 flex-col pt-4">
                    {stats.topServices.length === 0 ? (
                      <EmptyState
                        icon={Workflow}
                        title="No services tagged"
                        description="Add services to competitor profiles to reveal shared capabilities."
                        className="py-8"
                      />
                    ) : (
                      <div className="space-y-4">
                        {stats.topServices.map((service) => (
                          <div key={service.id}>
                            <div className="mb-1.5 flex items-center justify-between gap-3">
                              <span className="truncate text-xs text-ink-soft">{service.name}</span>
                              <span className="shrink-0 font-display text-[11px] font-medium text-muted">
                                {service.count}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-brand-500/70 to-brand-300 transition-[width] duration-700"
                                style={{
                                  width: `${Math.max(8, (service.count / maxServiceCount) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-4 text-[11px] text-muted">
                      <span>{stats.totals.technologies} technologies tracked</span>
                      <Link
                        to="/competitors"
                        className="inline-flex items-center gap-1 font-medium text-brand-300 transition hover:text-brand-200"
                      >
                        Explore
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader
                  title="Recently added"
                  description="The latest competitor profiles in this workspace."
                  action={
                    <Link
                      to="/competitors"
                      className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted transition hover:text-ink"
                    >
                      View all
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  }
                />
                <CardContent className="pt-4">
                  <div className="divide-y divide-white/[0.05]">
                    {stats.recentCompetitors.map((competitor) => (
                      <Link
                        key={competitor.id}
                        to={`/competitors/${competitor.id}`}
                        className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <Avatar name={competitor.name} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[13px] font-medium text-ink transition group-hover:text-brand-200">
                            {competitor.name}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {hostname(competitor.website)}
                          </p>
                        </div>
                        <Badge variant="outline" className="hidden sm:inline-flex">
                          {competitor.industry.name}
                        </Badge>
                        <span className="hidden w-24 text-right text-[11px] text-muted md:block">
                          {formatDate(competitor.createdAt)}
                        </span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-muted/40 transition group-hover:text-brand-300"
                          aria-hidden="true"
                        />
                      </Link>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
