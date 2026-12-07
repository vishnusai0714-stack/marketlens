import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Check,
  Copy,
  Cpu,
  ExternalLink,
  GitCompareArrows,
  Globe2,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  Workflow,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Avatar } from '../components/ui/avatar';
import { Badge } from '../components/ui/badge';
import { Button, buttonStyles } from '../components/ui/button';
import { Card, CardContent, CardHeader } from '../components/ui/card';
import { ConfirmDialog } from '../components/ui/confirm-dialog';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Skeleton } from '../components/ui/skeleton';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { ApiError, competitorsApi, researchApi } from '../lib/api';
import type { Competitor, ResearchNote, TagRef } from '../lib/types';
import { formatDate, formatDateTime, hostname } from '../lib/utils';

function TagList({ items, icon: Icon }: { items: TagRef[]; icon: typeof Workflow }) {
  if (items.length === 0) {
    return <p className="text-xs text-muted/60">Nothing tagged yet.</p>;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <span
          key={item.id}
          className="inline-flex items-center gap-1.5 rounded-none border border-line bg-surface-soft px-2.5 py-1.5 text-xs text-ink-soft"
        >
          <Icon className="h-3 w-3 text-muted/70" aria-hidden="true" />
          {item.name}
        </span>
      ))}
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-40" />
      <Card className="p-6">
        <div className="flex items-start gap-4">
          <Skeleton className="h-16 w-16 rounded-none" />
          <div className="flex-1 space-y-3">
            <Skeleton className="h-6 w-56" />
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
        </div>
      </Card>
      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="p-5">
            <Skeleton className="h-4 w-28" />
            <Skeleton className="mt-4 h-20 w-full" />
          </Card>
          <Card className="p-5">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="mt-4 h-12 w-full" />
          </Card>
        </div>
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

export function CompetitorDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  const {
    data: competitor,
    loading,
    error,
    refetch,
  } = useApiQuery<Competitor>((signal) => {
    if (!id) throw new Error('Competitor id is missing');
    return competitorsApi.get(id, signal);
  }, [id]);

  useDocumentTitle(competitor?.name ?? 'Competitor profile');

  const {
    data: researchNotes,
    loading: researchLoading,
  } = useApiQuery<{ data: ResearchNote[] }>(
    (signal) => researchApi.listNotes({ competitorId: id ?? '', page: 1, limit: 10 }, signal),
    [id],
  );

  const evidenceCount = researchNotes?.data?.reduce((sum, note) => sum + note.evidence.length, 0) ?? 0;

  const copyId = async () => {
    if (!competitor) return;
    try {
      await navigator.clipboard.writeText(competitor.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      toast.push({ tone: 'success', title: 'Record ID copied' });
    } catch {
      toast.push({ tone: 'error', title: 'Could not copy the record ID' });
    }
  };

  const deleteCompetitor = async () => {
    if (!competitor) return;
    setDeleting(true);

    try {
      await competitorsApi.remove(competitor.id);
      toast.push({
        tone: 'success',
        title: 'Competitor deleted',
        description: `${competitor.name} was removed from the workspace.`,
      });
      navigate('/competitors');
    } catch (requestError) {
      toast.push({
        tone: 'error',
        title: 'Unable to delete competitor',
        description:
          requestError instanceof ApiError ? requestError.message : 'An unexpected error occurred.',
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
            icon={Building2}
            title="Competitor not found"
            description="This profile may have been deleted, or the link is no longer valid."
            action={
              <Link to="/competitors" className={buttonStyles({ variant: 'secondary' })}>
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Back to competitors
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

  if (!competitor) return null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link to="/competitors" className="inline-flex items-center gap-1.5 transition hover:text-ink">
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Competitors
        </Link>
        <span className="text-muted/30">/</span>
        <span className="text-ink-soft">Profile</span>
      </div>

      <Card className="relative overflow-hidden">
        <div className="surface-grid absolute inset-0 opacity-30" aria-hidden="true" />
        <div
          className="absolute -top-24 -right-16 h-64 w-64 rounded-full bg-transparent blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 p-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={competitor.name} size="xl" className="mt-0.5" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-semibold tracking-[-0.02em] text-ink">
                  {competitor.name}
                </h1>
                <Badge variant="brand">{competitor.industry.name}</Badge>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                <a
                  href={competitor.website}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="inline-flex items-center gap-1.5 text-ink-soft transition hover:text-ink"
                >
                  <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {hostname(competitor.website)}
                  <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
                </a>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {competitor.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" />
                  Added {formatDate(competitor.createdAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to={`/competitors/${competitor.id}/edit`}
              className={buttonStyles({ variant: 'secondary', size: 'md' })}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit profile
            </Link>
            <Button variant="danger-ghost" size="icon" onClick={() => setDeleteOpen(true)} aria-label="Delete competitor">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Company overview"
              description="How this competitor is positioned in the market."
            />
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-7 text-ink-soft">
                {competitor.description}
              </p>
            </CardContent>
          </Card>

          <div className="grid gap-5 sm:grid-cols-2">
            <Card>
              <CardHeader
                title="Services"
                description={`${competitor.services.length} catalogued`}
              />
              <CardContent>
                <TagList items={competitor.services} icon={Workflow} />
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title="Technologies"
                description={`${competitor.technologies.length} catalogued`}
              />
              <CardContent>
                <TagList items={competitor.technologies} icon={Cpu} />
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Profile record" description="Structured source data for this profile." />
            <CardContent className="pt-3">
              <dl className="divide-y divide-line text-xs">
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Industry</dt>
                  <dd className="text-right font-medium text-ink-soft">{competitor.industry.name}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Website</dt>
                  <dd className="min-w-0 text-right">
                    <a
                      href={competitor.website}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex max-w-56 items-center gap-1 truncate font-medium text-ink transition hover:text-ink"
                    >
                      <span className="truncate">{hostname(competitor.website)}</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </a>
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Location</dt>
                  <dd className="text-right font-medium text-ink-soft">{competitor.location}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Created</dt>
                  <dd className="text-right font-medium text-ink-soft">
                    {formatDateTime(competitor.createdAt)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Last updated</dt>
                  <dd className="text-right font-medium text-ink-soft">
                    {formatDateTime(competitor.updatedAt)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-2.5">
                  <dt className="text-muted">Record ID</dt>
                  <dd className="flex min-w-0 items-center gap-1.5 text-right">
                    <code className="max-w-36 truncate font-mono text-[10px] text-muted">
                      {competitor.id}
                    </code>
                    <button
                      type="button"
                      onClick={() => void copyId()}
                      className="rounded p-1 text-muted transition hover:bg-surface-soft hover:text-ink"
                      aria-label="Copy record ID"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-ink" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card className="relative overflow-hidden">
            <div
              className="absolute -right-8 -bottom-10 h-32 w-32 rounded-full bg-transparent blur-2xl"
              aria-hidden="true"
            />
            <CardContent className="relative">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-none border border-line bg-transparent text-ink">
                  <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="text-xs font-medium text-ink">Service comparison</p>
                <Badge variant="brand" className="ml-auto">
                  Live
                </Badge>
              </div>
              <p className="mt-3 text-xs leading-5 text-muted">
                Compare this competitor's services and technologies side by side with others.
              </p>
              <div className="mt-4">
                <Link
                  to={`/compare?ids=${competitor.id}`}
                  className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                >
                  <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
                  Open in comparison
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              title="Research notes"
              description={
                competitor && researchNotes && researchNotes.data.length ? (
                  <>
                    {researchNotes.data.length} note{researchNotes.data.length === 1 ? '' : 's'} · {evidenceCount} evidence item{evidenceCount === 1 ? '' : 's'}
                  </>
                ) : (
                  'No research notes yet'
                )
              }
            />
            <CardContent className="pt-4">
              {researchLoading ? (
                <div className="h-20"><Skeleton className="h-4 w-full" /></div>
              ) : researchNotes && researchNotes.data.length > 0 ? (
                <>
                  <div className="mb-3 space-y-2">
                    {researchNotes.data.map((note) => (
                      <div key={note.id} className="p-2.5 rounded border border-line bg-surface-soft">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-medium text-ink truncate">{note.title}</h3>
                          <Badge variant="outline" className="text-[10px]">{note.verification}</Badge>
                        </div>
                        <p className="mt-0.5 text-[11px] text-ink-soft line-clamp-2">{note.description}</p>
                        <div className="mt-2 flex items-center gap-1 text-[10px] text-muted/60">
                          <span>{note.origin}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDate(note.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-line pt-3">
                    <Link
                      to={`/research/notes?competitorId=${competitor.id}`}
                      className={buttonStyles({ variant: 'secondary', size: 'sm' })}
                    >
                      View all research notes
                    </Link>
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={Plus}
                  title="No research notes"
                  description="Add notes to capture research findings for this competitor."
                  className="py-6"
                />
              )}
              <div className="mt-4">
                <Button
                  size="sm"
                  onClick={() => navigate(`/research/notes/create?competitorId=${competitor.id}`)}
                  className="w-full"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Research Note
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete competitor?"
        warning="This action cannot be undone. All stored profile data and service relationships for this competitor will be removed."
        description={`You are about to permanently delete ${competitor.name}.`}
        busy={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void deleteCompetitor()}
      />
    </div>
  );
}
