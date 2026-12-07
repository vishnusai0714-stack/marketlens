import { Building2, Cpu, FileBarChart2, Lightbulb, Workflow } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Badge } from '../components/ui/badge';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { PageHeader } from '../components/ui/page-header';
import { Skeleton } from '../components/ui/skeleton';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { categoryIntelligenceApi } from '../lib/api';
import type {
  CategoryResearchSummary,
  CompetitiveGap,
  IndustrySummary,
} from '../lib/types';

interface CategoryIntelligenceData {
  industries: IndustrySummary[];
  distribution: { industry: string; count: number }[];
  services: { name: string; count: number }[];
  technologies: { name: string; count: number }[];
  gaps: CompetitiveGap[];
  summaries: CategoryResearchSummary[];
}

const BAR_COLORS = ['#ffffff', '#cccccc', '#999999', '#666666', '#e6e6e6', '#3a3a3a'];

function SectionCard({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader title={title} description={description} />
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function CountList({
  items,
  icon: Icon,
  emptyLabel,
}: {
  items: { name: string; count: number }[];
  icon: typeof Workflow;
  emptyLabel: string;
}) {
  if (items.length === 0) return <p className="text-xs text-muted/60">{emptyLabel}</p>;
  return (
    <ul className="space-y-2">
      {items.slice(0, 8).map((item) => (
        <li key={item.name} className="flex items-center justify-between gap-3 text-xs">
          <span className="inline-flex min-w-0 items-center gap-1.5 text-ink-soft">
            <Icon className="h-3 w-3 shrink-0 text-muted/60" aria-hidden="true" />
            <span className="truncate">{item.name}</span>
          </span>
          <Badge variant="muted">{item.count}</Badge>
        </li>
      ))}
    </ul>
  );
}

export function CategoryIntelligencePage() {
  useDocumentTitle('Category intelligence');

  const { data, loading, error, refetch } = useApiQuery<CategoryIntelligenceData>(
    async (signal) => {
      const [industries, distribution, services, technologies, gaps, summaries] = await Promise.all([
        categoryIntelligenceApi.industries(signal),
        categoryIntelligenceApi.distribution(signal),
        categoryIntelligenceApi.services(signal),
        categoryIntelligenceApi.technologies(signal),
        categoryIntelligenceApi.gaps(signal),
        categoryIntelligenceApi.summaries(signal),
      ]);
      return {
        industries: industries.data,
        distribution: distribution.data,
        services: services.data,
        technologies: technologies.data,
        gaps: gaps.data,
        summaries: summaries.data,
      };
    },
    [],
  );

  const totalCompetitors =
    data?.summaries.reduce((sum, summary) => sum + summary.competitorCount, 0) ?? 0;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Market intelligence"
        title="Category intelligence"
        description="Understand how competitors cluster by industry, which capabilities are common and where gaps remain."
      />

      {error ? (
        <Card>
          <ErrorState message={error.message} onRetry={refetch} />
        </Card>
      ) : loading ? (
        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Card key={index} className="p-5">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="mt-3 h-7 w-16" />
              </Card>
            ))}
          </div>
          <Card className="p-5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-4 h-56 w-full" />
          </Card>
        </div>
      ) : !data || data.industries.length === 0 ? (
        <Card>
          <EmptyState
            icon={Building2}
            title="No category data yet"
            description="Add competitor profiles with industries and services to unlock category intelligence."
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Industries', value: data.industries.length },
              { label: 'Competitors', value: totalCompetitors },
              { label: 'Tracked services', value: data.services.length },
              { label: 'Competitive gaps', value: data.gaps.reduce((sum, gap) => sum + gap.gapOpportunities.length, 0) },
            ].map((stat) => (
              <Card key={stat.label} className="p-5">
                <p className="text-[11px] tracking-[0.12em] text-muted/70 uppercase">{stat.label}</p>
                <p className="mt-2 font-display text-2xl font-semibold text-ink">{stat.value}</p>
              </Card>
            ))}
          </div>

          <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
            <SectionCard
              title="Competitor distribution"
              description="How many competitors operate in each industry."
            >
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.distribution} margin={{ top: 8, right: 8, bottom: 8, left: -16 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" vertical={false} />
                    <XAxis
                      dataKey="industry"
                      tick={{ fill: '#666666', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#666666', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: 'rgba(0, 30, 43, 0.03)' }}
                      contentStyle={{
                        background: '#0d0d0d',
                        border: '1px solid #3a3a3a',
                        borderRadius: 8,
                        fontSize: 12,
                        color: '#ffffff',
                      }}
                    />
                    <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                      {data.distribution.map((entry, index) => (
                        <Cell key={entry.industry} fill={BAR_COLORS[index % BAR_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <div className="space-y-5">
              <SectionCard title="Popular services" description="Most common capabilities across competitors.">
                <CountList items={data.services} icon={Workflow} emptyLabel="No services recorded yet." />
              </SectionCard>
              <SectionCard title="Popular technologies" description="Most frequently detected platforms and tools.">
                <CountList items={data.technologies} icon={Cpu} emptyLabel="No technologies recorded yet." />
              </SectionCard>
            </div>
          </div>

          <SectionCard
            title="Competitive gaps"
            description="Capabilities shared across the market and the gaps they leave open."
          >
            {data.gaps.length === 0 ? (
              <p className="text-xs text-muted/60">No gaps identified yet.</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.gaps.map((gap) => (
                  <div key={gap.industry} className="rounded-none border border-line bg-surface-soft p-4">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-ink" aria-hidden="true" />
                      <h3 className="font-display text-sm font-semibold text-ink">{gap.industry}</h3>
                    </div>
                    <div className="mt-3">
                      <p className="text-[10px] tracking-wide text-muted/60 uppercase">Shared capabilities</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {gap.sharedCapabilities.length === 0 ? (
                          <span className="text-[11px] text-muted/60">None shared</span>
                        ) : (
                          gap.sharedCapabilities.slice(0, 8).map((capability) => (
                            <Badge key={capability} variant="outline">
                              {capability}
                            </Badge>
                          ))
                        )}
                      </div>
                    </div>
                    <div className="mt-3">
                      <p className="text-[10px] tracking-wide text-muted/60 uppercase">Gap opportunities</p>
                      {gap.gapOpportunities.length === 0 ? (
                        <p className="mt-1 text-[11px] text-muted/60">No gaps identified.</p>
                      ) : (
                        <ul className="mt-1.5 space-y-1">
                          {gap.gapOpportunities.slice(0, 6).map((opportunity) => (
                            <li key={opportunity} className="flex items-start gap-1.5 text-[11px] text-ink-soft">
                              <Lightbulb className="mt-0.5 h-3 w-3 shrink-0 text-amber-700" aria-hidden="true" />
                              {opportunity}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          <SectionCard
            title="Category research summaries"
            description="Research coverage and confidence by industry."
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-line text-[10px] tracking-[0.12em] text-muted/60 uppercase">
                    <th className="py-2 pr-4 font-medium">Industry</th>
                    <th className="py-2 pr-4 font-medium">Competitors</th>
                    <th className="py-2 pr-4 font-medium">Avg. confidence</th>
                    <th className="py-2 pr-4 font-medium">Verified ratio</th>
                    <th className="py-2 font-medium">Recent activity</th>
                  </tr>
                </thead>
                <tbody>
                  {data.summaries.map((summary) => (
                    <tr key={summary.industry} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-4 font-medium text-ink-soft">{summary.industry}</td>
                      <td className="py-2.5 pr-4 text-muted">{summary.competitorCount}</td>
                      <td className="py-2.5 pr-4 text-muted">{summary.averageConfidence}</td>
                      <td className="py-2.5 pr-4 text-muted">{summary.verifiedRatio}%</td>
                      <td className="py-2.5 text-muted">{summary.recentActivityCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <FileBarChart2 className="h-4 w-4 text-ink" aria-hidden="true" />
              <p className="text-xs text-muted">
                Category intelligence is derived from live competitor, trend and research records —
                nothing on this page is hardcoded.
              </p>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
