import {
  BarChart3,
  ClipboardList,
  Plus,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { PageHeader } from '../components/ui/page-header';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { researchApi } from '../lib/api';
import type { ResearchStats } from '../lib/types';
import { pluralize } from '../lib/utils';

function ResearchDashboardSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="p-5">
            <div className="h-3 w-24 animate-pulse rounded-full bg-surface-soft" />
            <div className="mt-4 h-8 w-16 animate-pulse rounded bg-surface-soft" />
            <div className="mt-3 h-3 w-32 animate-pulse rounded bg-surface-soft" />
          </Card>
        ))}
      </div>
      <Card className="p-5">
        <div className="h-4 w-40 animate-pulse rounded bg-surface-soft" />
        <div className="mt-6 space-y-4">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-8 w-full animate-pulse rounded bg-surface-soft" />
          ))}
        </div>
      </Card>
    </div>
  );
}

export function ResearchDashboardPage() {
  useDocumentTitle('Research Dashboard');
  const {
    data: stats,
    loading,
    error,
    refetch,
  } = useApiQuery<{ data: ResearchStats }>((signal) => researchApi.getStats(signal), []);

  if (error) {
    return (
      <div className="space-y-5">
        <PageHeader
          eyebrow="Research workspace"
          title="Research dashboard"
          description="Track research notes, evidence, and findings across your competitor intelligence."
        />
        <Card className="p-8 text-center">
          <p className="text-muted">{error.message}</p>
          <button
            type="button"
            onClick={refetch}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-ink hover:text-ink"
          >
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
            Retry
          </button>
        </Card>
      </div>
    );
  }

  const s = stats?.data;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Research workspace"
        title="Research dashboard"
        description="Track research notes, evidence, and findings across your competitor intelligence."
        actions={
          <Link
            to="/research/notes/new"
            className={buttonStyles({ size: 'md' })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add research note
          </Link>
        }
      />

      {loading || !s ? (
        <ResearchDashboardSkeleton />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">Research notes</p>
                  <span className="font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                    {s.totalNotes}
                  </span>
                </div>
                <ClipboardList className="h-6 w-6 text-muted" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[11px] text-muted/80">
                {pluralize(s.totalNotes, 'note')}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">Evidence items</p>
                  <span className="font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                    {s.totalEvidence}
                  </span>
                </div>
                <BarChart3 className="h-6 w-6 text-muted" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[11px] text-muted/80">
                {pluralize(s.totalEvidence, 'item')}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">Verified findings</p>
                  <span className="font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                    {s.verifiedFindings}
                  </span>
                </div>
                <ShieldCheck className="h-6 w-6 text-green-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[11px] text-muted/80">
                {pluralize(s.verifiedFindings, 'finding')}
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium text-muted">Unverified findings</p>
                  <span className="font-display text-[32px] leading-none font-semibold tracking-tight text-ink">
                    {s.unverifiedFindings}
                  </span>
                </div>
                <ShieldAlert className="h-6 w-6 text-amber-400" aria-hidden="true" />
              </div>
              <p className="mt-2 text-[11px] text-muted/80">
                {pluralize(s.unverifiedFindings, 'finding')}
              </p>
            </Card>
          </div>

          <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
            <Card>
              <CardHeader
                title="Activity feed"
                description="Recent research actions across the workspace."
              />
              <CardContent className="pt-4">
                <div className="space-y-4">
                  {s.recentActivity.length === 0 ? (
                    <div className="py-8 text-center text-muted">
                      <Sparkles className="h-6 w-6 mx-auto mb-2" aria-hidden="true" />
                      <p>No recent activity</p>
                      <p className="mt-1 text-[11px] text-muted/60">
                        Research activity will appear here as you add notes and evidence.
                      </p>
                    </div>
                  ) : (
                    <>
                      {s.recentActivity.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex items-start gap-3 border-b border-line pb-3 last:border-0 last:pb-0"
                        >
                          <div className="mt-1 h-2 w-2 rounded-full bg-surface-soft" aria-hidden="true" />
                          <div className="min-w-0 flex-1">
                            <p className="text-[12px] font-medium text-ink-soft">
                              {activity.description}
                            </p>
                            <p className="mt-0.5 text-[10px] text-muted">
                              {new Date(activity.createdAt).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="Quick actions"
                description="Start a new research thread."
              />
              <CardContent className="pt-4">
                <div className="grid gap-3">
                  <Link
                    to="/research/notes/new"
                    className={buttonStyles({ variant: 'ghost', size: 'md', className: 'w-full text-left' })}
                  >
                    <ClipboardList className="h-4 w-4 mr-2" aria-hidden="true" />
                    New research note
                  </Link>
                  <Link
                    to="/research/notes"
                    className={buttonStyles({ variant: 'ghost', size: 'md', className: 'w-full text-left' })}
                  >
                    <BarChart3 className="h-4 w-4 mr-2" aria-hidden="true" />
                    Browse all notes
                  </Link>
                  <Link
                    to="/competitors"
                    className={buttonStyles({ variant: 'ghost', size: 'md', className: 'w-full text-left' })}
                  >
                    Open competitor profiles
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}