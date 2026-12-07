import { ArrowLeft, Gauge, Lightbulb, Trash2, Users } from 'lucide-react';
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
import { ApiError, opportunitiesApi, scoringApi } from '../lib/api';
import type {
  Opportunity,
  ScoreCalculationResult,
  ScoreHistoryEntry,
} from '../lib/types';
import { formatDate, formatDateTime } from '../lib/utils';

const DIMENSIONS = [
  { key: 'marketDemand', label: 'Market demand' },
  { key: 'competitiveIntensity', label: 'Competitive intensity' },
  { key: 'marketGap', label: 'Market gap' },
  { key: 'growthPotential', label: 'Growth potential' },
  { key: 'evidenceConfidence', label: 'Evidence confidence' },
] as const;

type DimensionKey = (typeof DIMENSIONS)[number]['key'];
type ScoreInputs = Record<DimensionKey, number>;
type ScoreWeightsState = Record<DimensionKey, number>;

const DEFAULT_INPUTS: ScoreInputs = {
  marketDemand: 5,
  competitiveIntensity: 5,
  marketGap: 5,
  growthPotential: 5,
  evidenceConfidence: 5,
};

const DEFAULT_WEIGHTS: ScoreWeightsState = {
  marketDemand: 20,
  competitiveIntensity: 20,
  marketGap: 20,
  growthPotential: 20,
  evidenceConfidence: 20,
};

function scoreVariant(score: number) {
  if (score >= 70) return 'brand' as const;
  if (score >= 40) return 'outline' as const;
  return 'muted' as const;
}

function DetailSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-40" />
      <Card className="p-6">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="mt-3 h-3.5 w-80 max-w-full" />
      </Card>
    </div>
  );
}

export function OpportunityDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    data: opportunityData,
    loading,
    error,
    refetch,
  } = useApiQuery<{ data: Opportunity }>((signal) => {
    if (!id) throw new Error('Opportunity id is missing');
    return opportunitiesApi.get(id, signal);
  }, [id]);

  const opportunity = opportunityData?.data ?? null;

  const { data: scoreData, refetch: refetchScore } = useApiQuery<ScoreCalculationResult | null>(
    async (signal) => {
      if (!id) return null;
      try {
        const response = await scoringApi.get(id, signal);
        return response.data;
      } catch (requestError) {
        if (requestError instanceof ApiError && requestError.status === 404) return null;
        throw requestError;
      }
    },
    [id],
  );

  const { data: historyData, refetch: refetchHistory } = useApiQuery<{ data: ScoreHistoryEntry[] }>(
    async (signal) => {
      if (!id) return { data: [] };
      return scoringApi.history(id, signal);
    },
    [id],
  );

  useDocumentTitle(opportunity?.title ?? 'Opportunity');

  const [inputs, setInputs] = useState<ScoreInputs>(DEFAULT_INPUTS);
  const [weights, setWeights] = useState<ScoreWeightsState>(DEFAULT_WEIGHTS);
  const [calculating, setCalculating] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);

  const deleteOpportunity = async () => {
    if (!opportunity) return;
    setDeleting(true);
    try {
      await opportunitiesApi.remove(opportunity.id);
      toast.push({ tone: 'success', title: 'Opportunity deleted', description: `${opportunity.title} was removed.` });
      navigate('/opportunities');
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete opportunity',
        description: requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
      });
      setDeleting(false);
    }
  };

  const calculate = async () => {
    if (!opportunity) return;
    setScoreError(null);
    setCalculating(true);
    try {
      const response = await scoringApi.calculate({
        opportunityId: opportunity.id,
        ...inputs,
        weights,
      });
      toast.push({
        tone: 'success',
        title: 'Score calculated',
        description: `${response.data.overallScore}/100 · ${response.data.potential}`,
      });
      refetchScore();
      refetchHistory();
      refetch();
    } catch (requestError) {
      setScoreError(
        requestError instanceof ApiError ? requestError.message : 'Unable to calculate the score.',
      );
    } finally {
      setCalculating(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (error) {
    if (error instanceof ApiError && error.status === 404) {
      return (
        <Card>
          <EmptyState
            icon={Lightbulb}
            title="Opportunity not found"
            description="This opportunity may have been deleted, or the link is no longer valid."
            action={
              <Link to="/opportunities" className={buttonStyles({ variant: 'secondary' })}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to opportunities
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

  if (!opportunity) return null;

  const history = historyData?.data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/opportunities" className="inline-flex items-center gap-1.5 transition hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Opportunities
        </Link>
        <span className="text-muted/30">/</span>
        <span className="text-ink-soft">Opportunity details</span>
      </div>

      <Card className="relative overflow-hidden">
        <div className="relative flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                {opportunity.title}
              </h1>
              <Badge variant="outline">{opportunity.status.replace('_', ' ')}</Badge>
            </div>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              <span>{opportunity.industry.name}</span>
              <span className="text-muted/30">·</span>
              <span>Confidence {opportunity.confidence}</span>
              <span className="text-muted/30">·</span>
              <span>Created {formatDate(opportunity.createdAt)}</span>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <div className="rounded-none border border-line bg-surface-soft px-4 py-2 text-center">
              <p className="text-[10px] tracking-[0.12em] text-muted/60 uppercase">Score</p>
              <p className="font-display text-xl font-semibold text-ink">
                {scoreData?.overallScore ?? opportunity.score}
                <span className="text-xs text-muted">/100</span>
              </p>
            </div>
            <Badge variant={scoreVariant(scoreData?.overallScore ?? opportunity.score)}>
              {scoreData?.potential ?? 'Not scored'}
            </Badge>
            <Button variant="danger-ghost" size="icon" onClick={() => setDeleteOpen(true)} aria-label="Delete opportunity">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="Opportunity" description="Summary, problem and proposed response." />
            <CardContent className="space-y-4">
              <div>
                <p className="text-[10px] tracking-[0.12em] text-muted/60 uppercase">Description</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-soft">
                  {opportunity.description}
                </p>
              </div>
              <div>
                <p className="text-[10px] tracking-[0.12em] text-muted/60 uppercase">Market problem</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-soft">
                  {opportunity.marketProblem}
                </p>
              </div>
              <div>
                <p className="text-[10px] tracking-[0.12em] text-muted/60 uppercase">Proposed opportunity</p>
                <p className="mt-1 whitespace-pre-line text-sm leading-7 text-ink-soft">
                  {opportunity.proposedOpportunity}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Related competitors"
              description={`${opportunity.competitors.length} linked competitor${opportunity.competitors.length === 1 ? '' : 's'}`}
            />
            <CardContent>
              {opportunity.competitors.length === 0 ? (
                <p className="text-xs text-muted/60">No competitors are linked to this opportunity.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {opportunity.competitors.map((competitor) => (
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

          <Card>
            <CardHeader
              title="Score history"
              description="Every calculation is preserved as a historical record."
            />
            <CardContent>
              {history.length === 0 ? (
                <p className="text-xs text-muted/60">No scores calculated yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-line text-[10px] tracking-[0.12em] text-muted/60 uppercase">
                        <th className="py-2 pr-4 font-medium">Calculated</th>
                        <th className="py-2 pr-4 font-medium">Score</th>
                        <th className="py-2 pr-4 font-medium">Band</th>
                        <th className="py-2 font-medium">Dimensions (D/C/Gr/E)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {history.map((entry) => (
                        <tr key={entry.id} className="border-b border-line last:border-0">
                          <td className="py-2.5 pr-4 text-muted">{formatDateTime(entry.calculatedAt)}</td>
                          <td className="py-2.5 pr-4 font-medium text-ink-soft">{entry.overallScore}</td>
                          <td className="py-2.5 pr-4">
                            <Badge variant={scoreVariant(entry.overallScore)}>{entry.potential}</Badge>
                          </td>
                          <td className="py-2.5 text-muted">
                            {entry.breakdown.marketDemand}/{entry.breakdown.competitiveIntensity}/
                            {entry.breakdown.marketGap}/{entry.breakdown.growthPotential}/
                            {entry.breakdown.evidenceConfidence}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader
            title="Opportunity scoring"
            description="Scores are deterministic: weighted dimensions out of 10, scaled to 100."
          />
          <CardContent className="space-y-4">
            {scoreError ? (
              <p role="alert" className="rounded-none border border-rose-500/20 bg-rose-500/[0.06] p-2.5 text-xs text-rose-100/90">
                {scoreError}
              </p>
            ) : null}

            <div className="space-y-3.5">
              {DIMENSIONS.map((dimension) => (
                <div key={dimension.key}>
                  <div className="flex items-center justify-between gap-3">
                    <label htmlFor={`input-${dimension.key}`} className="text-xs text-ink-soft">
                      {dimension.label}
                    </label>
                    <span className="text-xs font-medium text-ink">{inputs[dimension.key]}/10</span>
                  </div>
                  <input
                    id={`input-${dimension.key}`}
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={inputs[dimension.key]}
                    onChange={(event) =>
                      setInputs((previous) => ({ ...previous, [dimension.key]: Number(event.target.value) }))
                    }
                    className="mt-1.5 w-full accent-brand-400"
                  />
                </div>
              ))}
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-[10px] tracking-[0.12em] text-muted/60 uppercase">Weights</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {DIMENSIONS.map((dimension) => (
                  <label key={dimension.key} className="flex items-center justify-between gap-2 text-[11px] text-muted">
                    <span className="truncate">{dimension.label}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={weights[dimension.key]}
                      onChange={(event) =>
                        setWeights((previous) => ({
                          ...previous,
                          [dimension.key]: Math.max(0, Math.min(100, Number(event.target.value) || 0)),
                        }))
                      }
                      className="w-14 rounded-md border border-line bg-surface-soft px-1.5 py-1 text-right text-[11px] text-ink-soft"
                    />
                  </label>
                ))}
              </div>
            </div>

            <Button className="w-full" onClick={() => void calculate()} loading={calculating}>
              <Gauge className="h-4 w-4" aria-hidden="true" />
              Calculate score
            </Button>

            {scoreData ? (
              <div className="rounded-none border border-line bg-surface-soft p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-medium text-ink">Breakdown</p>
                  <Badge variant={scoreVariant(scoreData.overallScore)}>
                    {scoreData.overallScore}/100 · {scoreData.potential}
                  </Badge>
                </div>
                <table className="mt-2 w-full text-left text-[11px]">
                  <thead>
                    <tr className="text-[9px] tracking-[0.1em] text-muted/60 uppercase">
                      <th className="py-1 font-medium">Dimension</th>
                      <th className="py-1 text-right font-medium">Score</th>
                      <th className="py-1 text-right font-medium">Weight</th>
                      <th className="py-1 text-right font-medium">Weighted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DIMENSIONS.map((dimension) => (
                      <tr key={dimension.key} className="border-t border-line">
                        <td className="py-1.5 text-muted">{dimension.label}</td>
                        <td className="py-1.5 text-right text-ink-soft">
                          {scoreData.breakdown[dimension.key]}
                        </td>
                        <td className="py-1.5 text-right text-muted">
                          {scoreData.breakdown.weights[dimension.key]}
                        </td>
                        <td className="py-1.5 text-right text-ink-soft">
                          {Math.round(
                            ((scoreData.breakdown[dimension.key] *
                              scoreData.breakdown.weights[dimension.key]) /
                              100) *
                              100,
                          ) / 100}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-2 text-[10px] leading-4 text-muted/60">
                  {scoreData.breakdown.explanation}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete opportunity?"
        description={`You are about to permanently delete ${opportunity.title}.`}
        busy={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void deleteOpportunity()}
      />
    </div>
  );
}
