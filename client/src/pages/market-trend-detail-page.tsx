import {
  ArrowLeft,
  CalendarDays,
  ExternalLink,
  TrendingUp,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../components/ui/badge';
import { Button, buttonStyles } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Skeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { ApiError, marketTrendsApi } from '../lib/api';
import type { MarketTrend } from '../lib/types';
import { formatDate, formatDateTime, hostname } from '../lib/utils';

function DetailSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-40" />
      <Card className="p-6">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="mt-3 h-3.5 w-80 max-w-full" />
      </Card>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <Card className="p-5">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-28 w-full" />
        </Card>
        <Card className="p-5">
          <Skeleton className="h-4 w-28" />
          <div className="mt-5 space-y-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-5 w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function statusVariant(status: string) {
  if (status === 'GROWING') return 'brand' as const;
  if (status === 'DECLINING') return 'danger' as const;
  return 'outline' as const;
}

export function MarketTrendDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { data, loading, error, refetch } = useApiQuery<{ data: MarketTrend }>((signal) => {
    if (!id) throw new Error('Trend id is missing');
    return marketTrendsApi.get(id, signal);
  }, [id]);

  const trend = data?.data ?? null;
  useDocumentTitle(trend?.title ?? 'Market trend');

  const deleteTrend = async () => {
    if (!trend) return;
    setDeleting(true);
    try {
      await marketTrendsApi.remove(trend.id);
      toast.push({ tone: 'success', title: 'Trend deleted', description: `${trend.title} was removed.` });
      navigate('/market-trends');
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete trend',
        description: requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
      setDeleting(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <Card>
          <EmptyState
            icon={TrendingUp}
            title="Trend not found"
            description="This trend may have been deleted, or the link is no longer valid."
            action={
              <Link to="/market-trends" className={buttonStyles({ variant: 'secondary' })}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to trends
              </Link>
            }
          />
        </Card>
      );
    }
    return (
      <Card>
        <ErrorState message={error.message} onRetry={refetch} />
      </Card>
    );
  }

  if (!trend) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/market-trends" className="inline-flex items-center gap-1.5 transition hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Market trends
        </Link>
        <span className="text-muted/30">/</span>
        <span className="text-ink-soft">Trend details</span>
      </div>

      <Card className="relative overflow-hidden">
        <div className="relative flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                {trend.title}
              </h1>
              <Badge variant={statusVariant(trend.status)}>{trend.status}</Badge>
              <Badge variant="outline">{trend.verification}</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              <span>{trend.industry.name}</span>
              <span className="text-muted/30">·</span>
              <span>{trend.category}</span>
              <span className="text-muted/30">·</span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                Updated {formatDate(trend.lastUpdated)}
              </span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button variant="danger-ghost" size="icon" onClick={() => setDeleteOpen(true)} aria-label="Delete trend">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Description" description="What is changing and why it matters." />
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-7 text-ink-soft">{trend.description}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Related competitors"
              description={`${trend.competitors.length} linked competitor${trend.competitors.length === 1 ? '' : 's'}`}
            />
            <CardContent>
              {trend.competitors.length === 0 ? (
                <p className="text-xs text-muted/60">No competitors are linked to this trend.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {trend.competitors.map((competitor) => (
                    <Link
                      key={competitor.id}
                      to={`/competitors/${competitor.id}`}
                      className="inline-flex items-center gap-1.5 rounded-none border border-line bg-surface-soft px-2.5 py-1.5 text-xs text-ink-soft transition hover:border-ink/25 hover:text-ink"
                    >
                      <Users className="h-3 w-3 text-muted/70" aria-hidden="true" />
                      {competitor.name}
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Trend record" description="Structured signal data." />
            <CardContent className="pt-3">
              <dl className="divide-y divide-line text-xs">
                {[
                  ['Industry', trend.industry.name],
                  ['Category', trend.category],
                  ['Status', trend.status],
                  ['Origin', trend.origin.replace('_', ' ')],
                  ['Confidence', trend.confidence],
                  ['Verification', trend.verification],
                  ['First observed', formatDate(trend.firstObserved)],
                  ['Last updated', formatDateTime(trend.lastUpdated)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-muted">{label}</dt>
                    <dd className="text-right font-medium text-ink-soft">{value}</dd>
                  </div>
                ))}
                {trend.sourceUrl ? (
                  <div className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-muted">Source</dt>
                    <dd className="min-w-0 text-right">
                      <a
                        href={trend.sourceUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex max-w-56 items-center gap-1 truncate font-medium text-ink transition hover:text-ink"
                      >
                        <span className="truncate">{trend.sourceTitle || hostname(trend.sourceUrl)}</span>
                        <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete trend?"
        description={`You are about to permanently delete ${trend.title}.`}
        busy={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void deleteTrend()}
      />
    </div>
  );
}
