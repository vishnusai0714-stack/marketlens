import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  Circle,
  Cpu,
  Globe2,
  Layers3,
  Lightbulb,
  Save,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button, buttonStyles } from '../components/ui/button';
import { Card, CardContent } from '../components/ui/card';
import { EmptyState, ErrorState } from '../components/ui/empty-state';
import { Field, Input, Textarea } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { Skeleton } from '../components/ui/skeleton';
import { TagInput } from '../components/ui/tag-input';
import { useToast } from '../components/ui/toast';
import { useApiQuery } from '../hooks/use-api-query';
import { useDocumentTitle } from '../hooks/use-document-title';
import { ApiError, competitorsApi, metaApi } from '../lib/api';
import {
  EMPTY_COMPETITOR_FORM,
  competitorFormSchema,
  type CompetitorFormValues,
} from '../lib/competitor-form-schema';
import type { Competitor, CompetitorInput, ExtractedMetadata, MetaResponse } from '../lib/types';
import { cn } from '../lib/utils';

function toFormValues(competitor: Competitor): CompetitorFormValues {
  return {
    name: competitor.name,
    website: competitor.website,
    industry: competitor.industry.name,
    location: competitor.location,
    description: competitor.description,
    services: competitor.services.map((service) => service.name),
    technologies: competitor.technologies.map((technology) => technology.name),
  };
}

function FormSkeleton() {
  return (
    <div className="space-y-5">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-9 w-72" />
      <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
        <Card className="p-6">
          <div className="grid gap-5 sm:grid-cols-2">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="space-y-2">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            ))}
          </div>
          <Skeleton className="mt-6 h-32 w-full" />
        </Card>
        <Card className="p-6">
          <Skeleton className="h-4 w-32" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-4 w-full" />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function SectionHeading({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Building2;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-white/[0.06] px-5 py-4 sm:px-6">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-brand-400/15 bg-brand-400/[0.07] text-brand-300">
        <Icon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
      </span>
      <div>
        <h2 className="font-display text-sm font-semibold text-ink">{title}</h2>
        <p className="mt-0.5 text-[11px] leading-5 text-muted">{description}</p>
      </div>
    </div>
  );
}

function Checklist({ values }: { values: CompetitorFormValues }) {
  const checks = [
    { label: 'Company name', done: values.name.trim().length >= 2 },
    { label: 'Public website', done: values.website.trim().length >= 4 },
    { label: 'Industry category', done: values.industry.trim().length >= 2 },
    { label: 'Location', done: values.location.trim().length >= 2 },
    { label: 'Description (10+ characters)', done: values.description.trim().length >= 10 },
    { label: 'At least one service', done: values.services.length > 0 },
    { label: 'At least one technology', done: values.technologies.length > 0 },
  ];

  const done = checks.filter((check) => check.done).length;
  const progress = Math.round((done / checks.length) * 100);

  return (
    <Card>
      <CardContent>
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-ink">Profile completeness</h2>
          <span className="font-display text-xs font-medium text-brand-300">{progress}%</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
          <div
            className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-300 transition-[width] duration-500"
            style={{ width: `${progress}%` }}
          />
        </div>
        <ul className="mt-4 space-y-2">
          {checks.map((check) => (
            <li key={check.label} className="flex items-center gap-2 text-[11px]">
              {check.done ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-brand-300" aria-hidden="true" />
              ) : (
                <Circle className="h-3.5 w-3.5 shrink-0 text-muted/30" aria-hidden="true" />
              )}
              <span className={check.done ? 'text-ink-soft' : 'text-muted/60'}>{check.label}</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

interface CompetitorFormProps {
  competitorId?: string;
  initial?: Competitor;
}

function CompetitorForm({ competitorId, initial }: CompetitorFormProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const isEdit = Boolean(competitorId);

  useDocumentTitle(isEdit ? 'Edit competitor' : 'New competitor');

  const [values, setValues] = useState<CompetitorFormValues>(
    initial ? toFormValues(initial) : EMPTY_COMPETITOR_FORM,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedMetadata | null>(null);
  const [extractError, setExtractError] = useState<string | null>(null);

  const { data: meta } = useApiQuery<MetaResponse>((signal) => metaApi.get(signal), []);

  const setField = <K extends keyof CompetitorFormValues>(
    key: K,
    value: CompetitorFormValues[K],
  ) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
    setFormError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = competitorFormSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      setFormError('Please review the highlighted fields before saving.');
      const firstKey = Object.keys(fieldErrors)[0];
      if (firstKey) document.getElementById(firstKey)?.focus();
      return;
    }

    setSaving(true);

    try {
      const payload: CompetitorInput = parsed.data;
      const saved = isEdit
        ? await competitorsApi.update(competitorId as string, payload)
        : await competitorsApi.create(payload);

      toast.push({
        tone: 'success',
        title: isEdit ? 'Competitor updated' : 'Competitor created',
        description: isEdit
          ? `${saved.name} was saved successfully.`
          : `${saved.name} is now part of your market map.`,
      });
      navigate(`/competitors/${saved.id}`);
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        const fieldErrors = requestError.fieldErrors();
        if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
        setFormError(requestError.message);

        const firstKey = Object.keys(fieldErrors)[0];
        if (firstKey) document.getElementById(firstKey)?.focus();
      } else {
        setFormError('An unexpected error occurred while saving this profile.');
      }
      setSaving(false);
    }
  };

  const cancelTo = competitorId ? `/competitors/${competitorId}` : '/competitors';
  const serviceSuggestions = meta?.services.map((item) => item.name) ?? [];
  const technologySuggestions = meta?.technologies.map((item) => item.name) ?? [];

  const handleExtract = async () => {
    const url = values.website.trim();
    if (!url) {
      setExtractError('Enter a website URL first');
      return;
    }

    setExtracting(true);
    setExtractError(null);
    setExtractedData(null);

    try {
      const extracted = await competitorsApi.extract(url);
      setExtractedData(extracted);
      toast.push({
        tone: 'success',
        title: 'Metadata extracted',
        description: 'Review the extracted fields below, then apply them to the form.',
      });
    } catch (requestError) {
      if (requestError instanceof ApiError) {
        setExtractError(requestError.message);
      } else {
        setExtractError('An unexpected error occurred during extraction.');
      }
    } finally {
      setExtracting(false);
    }
  };

  const applyExtracted = () => {
    if (!extractedData) return;

    setValues((prev) => ({
      ...prev,
      name: extractedData.name ?? prev.name,
      website: extractedData.website ?? prev.website,
      industry: extractedData.industry ?? prev.industry,
      location: extractedData.location ?? prev.location,
      description: extractedData.description ?? prev.description,
      services: extractedData.services.length > 0
        ? [...new Set([...prev.services, ...extractedData.services])]
        : prev.services,
      technologies: extractedData.technologies.length > 0
        ? [...new Set([...prev.technologies, ...extractedData.technologies])]
        : prev.technologies,
    }));

    toast.push({
      tone: 'success',
      title: 'Fields populated',
      description: 'Review and edit the extracted data before saving.',
    });
    setExtractedData(null);
    setExtractError(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
        <Link
          to={cancelTo}
          className="inline-flex items-center gap-1.5 transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          {isEdit ? 'Back to profile' : 'Competitors'}
        </Link>
        <span className="text-muted/30">/</span>
        <span className="text-ink-soft">{isEdit ? 'Edit' : 'New profile'}</span>
      </div>

      <PageHeader
        eyebrow="Competitor profile"
        title={isEdit ? `Edit ${initial?.name ?? 'competitor'}` : 'Add a competitor'}
        description={
          isEdit
            ? 'Update the structured record used across comparisons, filters and reports.'
            : 'Capture the core signals you need to benchmark this company against your market.'
        }
        actions={
          <>
            <Link to={cancelTo} className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              Cancel
            </Link>
            <Button type="submit" form="competitor-form" loading={saving}>
              <Save className="h-4 w-4" aria-hidden="true" />
              {isEdit ? 'Save changes' : 'Create profile'}
            </Button>
          </>
        }
      />

      <form id="competitor-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="grid gap-5 xl:grid-cols-[1.55fr_1fr]">
          <div className="space-y-5">
            {formError ? (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3.5"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                <p className="text-xs leading-5 text-rose-100/90">{formError}</p>
              </div>
            ) : null}

            <Card>
              <SectionHeading
                icon={Building2}
                title="Company identity"
                description="The public-facing facts that anchor this competitor record."
              />
              <CardContent className="space-y-5">
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label="Company name" htmlFor="name" required error={errors.name}>
                    <Input
                      id="name"
                      value={values.name}
                      onChange={(event) => setField('name', event.target.value)}
                      placeholder="e.g. Northbeam Analytics"
                      invalid={Boolean(errors.name)}
                      autoComplete="organization"
                      autoFocus
                    />
                  </Field>

                  <Field
                    label="Website"
                    htmlFor="website"
                    required
                    error={errors.website}
                    hint="Public homepage. https:// is added automatically."
                  >
                    <div className="flex gap-2">
                      <Input
                        id="website"
                        value={values.website}
                        onChange={(event) => setField('website', event.target.value)}
                        placeholder="acme.com"
                        invalid={Boolean(errors.website)}
                        inputMode="url"
                        autoComplete="url"
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon"
                        onClick={handleExtract}
                        loading={extracting}
                        disabled={extracting || !values.website.trim()}
                        aria-label="Extract metadata from website"
                        title="Extract metadata from website (Sparkles icon)"
                      >
                        <Sparkles className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                                    </Field>

                  {extractedData && (
                    <Card className="border-brand-400/30 bg-brand-400/[0.03]">
                      <CardContent>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <Sparkles className="h-4 w-4 text-brand-300" aria-hidden="true" />
                            <div>
                              <h3 className="font-display text-sm font-semibold text-ink">Extracted metadata ready</h3>
                              <p className="text-[11px] text-muted">Review and apply the data extracted from <code className="text-brand-300">{values.website}</code></p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => { setExtractedData(null); setExtractError(null); }}
                            >
                              Dismiss
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={applyExtracted}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Apply to form
                            </Button>
                          </div>
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                          {extractedData.name && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Company name</p>
                              <p className="text-sm text-ink">{extractedData.name}</p>
                            </div>
                          )}
                          {extractedData.website && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Website</p>
                              <p className="text-sm text-ink font-mono">{extractedData.website}</p>
                            </div>
                          )}
                          {extractedData.industry && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Industry</p>
                              <p className="text-sm text-ink">{extractedData.industry}</p>
                            </div>
                          )}
                          {extractedData.location && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Location</p>
                              <p className="text-sm text-ink">{extractedData.location}</p>
                            </div>
                          )}
                          {extractedData.description && (
                            <div className="sm:col-span-2 space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Description</p>
                              <p className="text-sm text-ink-soft line-clamp-2">{extractedData.description}</p>
                            </div>
                          )}
                          {extractedData.services.length > 0 && (
                            <div className="sm:col-span-2 space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Services ({extractedData.services.length})</p>
                              <div className="flex flex-wrap gap-1.5">
                                {extractedData.services.slice(0, 10).map((service) => (
                                  <span key={service} className="px-2 py-0.5 text-[10px] rounded border border-white/[0.08] bg-white/[0.03] text-ink-soft">{service}</span>
                                ))}
                                {extractedData.services.length > 10 && (
                                  <span className="px-2 py-0.5 text-[10px] rounded border border-white/[0.08] bg-white/[0.03] text-muted">+{extractedData.services.length - 10} more</span>
                                )}
                              </div>
                            </div>
                          )}
                          {extractedData.technologies.length > 0 && (
                            <div className="sm:col-span-2 space-y-1">
                              <p className="text-[10px] font-medium text-muted uppercase tracking-wide">Technologies ({extractedData.technologies.length})</p>
                              <div className="flex flex-wrap gap-1.5">
                                {extractedData.technologies.slice(0, 10).map((tech) => (
                                  <span key={tech} className="px-2 py-0.5 text-[10px] rounded border border-white/[0.08] bg-white/[0.03] text-ink-soft">{tech}</span>
                                ))}
                                {extractedData.technologies.length > 10 && (
                                  <span className="px-2 py-0.5 text-[10px] rounded border border-white/[0.08] bg-white/[0.03] text-muted">+{extractedData.technologies.length - 10} more</span>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {extractError && (
                    <div
                      role="alert"
                      className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/[0.06] p-3"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0 text-rose-300" aria-hidden="true" />
                      <p className="text-xs text-rose-100/90">{extractError}</p>
                    </div>
                  )}

                  <Field label="Industry" htmlFor="industry" required error={errors.industry} hint="Pick an existing category or create a new one.">
                    <Input
                      id="industry"
                      value={values.industry}
                      onChange={(event) => setField('industry', event.target.value)}
                      placeholder="e.g. Fintech"
                      invalid={Boolean(errors.industry)}
                      list="industry-options"
                      autoComplete="off"
                    />
                    <datalist id="industry-options">
                      {meta?.industries.map((industry) => (
                        <option key={industry.id} value={industry.name} />
                      ))}
                    </datalist>
                  </Field>

                  <Field label="Location" htmlFor="location" required error={errors.location}>
                    <Input
                      id="location"
                      value={values.location}
                      onChange={(event) => setField('location', event.target.value)}
                      placeholder="e.g. London, United Kingdom"
                      invalid={Boolean(errors.location)}
                      autoComplete="address-level2"
                    />
                  </Field>
                </div>

                <Field
                  label="Description"
                  htmlFor="description"
                  required
                  error={errors.description}
                  action={
                    <span
                      className={cn(
                        'text-[10px]',
                        values.description.length > 3000 ? 'text-rose-300' : 'text-muted/60',
                      )}
                    >
                      {values.description.length}/3000
                    </span>
                  }
                >
                  <Textarea
                    id="description"
                    value={values.description}
                    onChange={(event) => setField('description', event.target.value)}
                    placeholder="What does this company do, who does it serve, and where is it positioned?"
                    invalid={Boolean(errors.description)}
                    maxLength={3000}
                    rows={6}
                  />
                </Field>
              </CardContent>
            </Card>

            <Card>
              <SectionHeading
                icon={Layers3}
                title="Services & technologies"
                description="Normalised tags power filters, comparison and gap analysis."
              />
              <CardContent className="grid gap-5 sm:grid-cols-2">
                <TagInput
                  id="services"
                  label="Services"
                  values={values.services}
                  onChange={(next) => setField('services', next)}
                  suggestions={serviceSuggestions}
                  placeholder="e.g. Market Intelligence"
                  hint="Add each market-facing service this company offers."
                  error={errors.services}
                />
                <TagInput
                  id="technologies"
                  label="Technologies"
                  values={values.technologies}
                  onChange={(next) => setField('technologies', next)}
                  suggestions={technologySuggestions}
                  placeholder="e.g. PostgreSQL"
                  hint="Add platforms, frameworks and tools you can verify."
                  error={errors.technologies}
                />
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-2 border-t border-white/[0.06] pt-4">
              <Link to={cancelTo} className={buttonStyles({ variant: 'secondary', size: 'md' })}>
                Cancel
              </Link>
              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" aria-hidden="true" />
                {isEdit ? 'Save changes' : 'Create profile'}
              </Button>
            </div>
          </div>

          <aside className="space-y-4">
            <Checklist values={values} />

            <Card>
              <CardContent>
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <h2 className="font-display text-sm font-semibold text-ink">Research guidance</h2>
                </div>
                <ul className="mt-3 space-y-2.5 text-[11px] leading-5 text-muted">
                  <li className="flex gap-2">
                    <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/60" aria-hidden="true" />
                    Use the public homepage, not campaign or login URLs.
                  </li>
                  <li className="flex gap-2">
                    <Workflow className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/60" aria-hidden="true" />
                    Keep service names consistent with other profiles for clean comparisons.
                  </li>
                  <li className="flex gap-2">
                    <Cpu className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted/60" aria-hidden="true" />
                    Only record technologies you can verify on the public site or job posts.
                  </li>
                </ul>
              </CardContent>
            </Card>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
              <p className="text-[10px] tracking-[0.14em] text-muted/60 uppercase">Data note</p>
              <p className="mt-2 text-[11px] leading-5 text-muted">
                Profiles are stored in PostgreSQL. Duplicate company names and websites are blocked
                at the database level.
              </p>
            </div>
          </aside>
        </div>
      </form>
    </div>
  );
}

function EditCompetitorRoute({ id }: { id: string }) {
  const { data, loading, error, refetch } = useApiQuery<Competitor>(
    (signal) => competitorsApi.get(id, signal),
    [id],
  );

  if (loading) return <FormSkeleton />;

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

  if (!data) return null;
  return <CompetitorForm competitorId={id} initial={data} />;
}

export function CompetitorFormPage() {
  const { id } = useParams<{ id: string }>();
  return id ? <EditCompetitorRoute id={id} /> : <CompetitorForm />;
}
