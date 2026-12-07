
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button, buttonStyles } from '../components/ui/button';
import { ErrorState } from '../components/ui/empty-state';
import { Input, Select } from '../components/ui/input';
import { PageHeader } from '../components/ui/page-header';
import { TagInput } from '../components/ui/tag-input';
import { useToast } from '../components/ui/toast';
import { researchApi } from '../lib/api';
import type { ResearchNoteInput } from '../lib/types';

const CATEGORY_OPTIONS = [
  { value: 'BUSINESS_STRATEGY', label: 'Business strategy' },
  { value: 'PRICING', label: 'Pricing' },
  { value: 'PRODUCTS', label: 'Products' },
  { value: 'MARKETING', label: 'Marketing' },
  { value: 'TECHNOLOGY', label: 'Technology' },
  { value: 'CUSTOMER_EXPERIENCE', label: 'Customer experience' },
  { value: 'MARKET_POSITION', label: 'Market position' },
  { value: 'GENERAL_RESEARCH', label: 'General research' },
] as const;

const CONFIDENCE_OPTIONS = [
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
] as const;

const VERIFICATION_OPTIONS = [
  { value: 'UNVERIFIED', label: 'Unverified' },
  { value: 'VERIFIED', label: 'Verified' },
  { value: 'DISPUTED', label: 'Disputed' },
] as const;

const ORIGIN_OPTIONS = [
  { value: 'HUMAN_RESEARCH', label: 'Human research' },
  { value: 'AI_GENERATED', label: 'AI generated' },
  { value: 'IMPORTED', label: 'Imported' },
] as const;

export function ResearchNoteFormPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const isEdit = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<ResearchNoteInput>({
    title: '',
    description: '',
    category: 'GENERAL_RESEARCH',
    confidence: 'MEDIUM',
    verification: 'UNVERIFIED',
    origin: 'HUMAN_RESEARCH',
    tags: [],
    competitorId: '',
  });

  useEffect(() => {
    const competitorId = params.get('competitorId') ?? '';
    setForm((prev) => ({ ...prev, competitorId }));
  }, [params]);

  const updateField = (key: keyof ResearchNoteInput, value: unknown) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isEdit && id) {
        await researchApi.updateNote(id, form);
        toast.push({ tone: 'success', title: 'Research note updated' });
      } else {
        await researchApi.createNote(form);
        toast.push({ tone: 'success', title: 'Research note created' });
      }
      navigate('/research/notes');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unexpected error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Research workspace"
        title={isEdit ? 'Edit research note' : 'New research note'}
        description={isEdit ? 'Update findings and verification status.' : 'Capture findings, sources and confidence for a competitor.'}
        actions={
          <Link to="/research/notes" className={buttonStyles({ variant: 'ghost', size: 'md' })}>
            Cancel
          </Link>
        }
      />

      {error && <ErrorState message={error} />}

      {!error && (
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-[11px] font-medium text-ink-soft">Title</label>
              <Input
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="e.g. Q3 pricing shift"
                disabled={loading}
                required
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-medium text-ink-soft">Category</label>
              <Select
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                disabled={loading}
                className="text-xs"
              >
                {CATEGORY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-medium text-ink-soft">Confidence</label>
              <Select
                value={form.confidence}
                onChange={(e) => updateField('confidence', e.target.value)}
                disabled={loading}
                className="text-xs"
              >
                {CONFIDENCE_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-medium text-ink-soft">Verification</label>
              <Select
                value={form.verification}
                onChange={(e) => updateField('verification', e.target.value)}
                disabled={loading}
                className="text-xs"
              >
                {VERIFICATION_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-medium text-ink-soft">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Summarize the finding and why it matters…"
              rows={4}
              className="block w-full rounded-none border border-line bg-surface-soft px-3 py-2 text-[12px] text-ink placeholder:text-muted/50 focus:outline-none focus:ring-1 focus:ring-brand-500 disabled:cursor-not-allowed"
              disabled={loading}
              required
            />
          </div>

                      <div className="flex flex-col gap-2">
              <label className="text-[11px] font-medium text-ink-soft">Origin</label>
              <Select
                value={form.origin}
                onChange={(e) => updateField('origin', e.target.value)}
                disabled={loading}
                className="text-xs"
              >
                {ORIGIN_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-[11px] font-medium text-ink-soft">Competitor</label>
            <Input
              value={form.competitorId}
              placeholder="Competitor ID"
              disabled={loading}
              className="text-xs"
              required
            />
            <p className="text-[10px] text-muted">Enter the competitor ID this note belongs to.</p>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-[11px] font-medium text-ink-soft">Tags</label>
            <TagInput id="note-tags" label="Tags" values={form.tags} onChange={(v) => updateField('tags', v)} placeholder="Add a tag…" />
          </div>

          <div className="flex items-end gap-3 pt-3 border-t border-line">
            <Button type="button" variant="ghost" onClick={() => navigate('/research/notes')} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading} className="flex-1">
              {loading ? 'Saving…' : isEdit ? 'Save changes' : 'Create note'}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}