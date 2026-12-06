import { Plus, X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { cn } from '../../lib/utils';
import { Field, Input } from './input';

interface TagInputProps {
  id: string;
  label: string;
  values: string[];
  onChange: (values: string[]) => void;
  suggestions?: string[];
  placeholder?: string;
  hint?: string;
  error?: string;
  max?: number;
}

export function TagInput({
  id,
  label,
  values,
  onChange,
  suggestions = [],
  placeholder = 'Type and press Enter',
  hint,
  error,
  max = 30,
}: TagInputProps) {
  const [draft, setDraft] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const addValues = (raw: string) => {
    const candidates = raw
      .split(',')
      .map((value) => value.trim().replace(/\s+/g, ' '))
      .filter(Boolean);

    if (candidates.length === 0) return;

    const next = [...values];
    for (const candidate of candidates) {
      if (next.length >= max) {
        setLocalError(`You can add up to ${max} items`);
        break;
      }
      if (!next.some((value) => value.toLowerCase() === candidate.toLowerCase())) {
        next.push(candidate);
      }
    }

    if (next.length !== values.length) {
      onChange(next);
      setLocalError(null);
    }
    setDraft('');
  };

  const remove = (value: string) => {
    onChange(values.filter((item) => item !== value));
    setLocalError(null);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === 'Enter' || event.key === ',') && draft.trim()) {
      event.preventDefault();
      addValues(draft);
      return;
    }
    if (event.key === 'Backspace' && !draft && values.length > 0) {
      onChange(values.slice(0, -1));
    }
  };

  const availableSuggestions = suggestions
    .filter((suggestion) => !values.some((value) => value.toLowerCase() === suggestion.toLowerCase()))
    .slice(0, 6);

  return (
    <Field
      label={label}
      htmlFor={id}
      hint={hint ?? 'Press Enter or comma to add each item.'}
      error={localError ?? error}
    >
      {values.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.055] py-1 pr-1 pl-2.5 text-xs text-ink-soft"
            >
              {value}
              <button
                type="button"
                onClick={() => remove(value)}
                className="rounded-md p-0.5 text-muted transition hover:bg-white/10 hover:text-rose-300"
                aria-label={`Remove ${value}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <Input
          id={id}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          className="pr-11"
          invalid={Boolean(localError ?? error)}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => addValues(draft)}
          disabled={!draft.trim()}
          className="absolute top-1/2 right-1.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-muted transition hover:bg-white/[0.06] hover:text-brand-300 disabled:opacity-30"
          aria-label={`Add ${label.toLowerCase()}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {availableSuggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="text-[11px] text-muted/70">Suggestions</span>
          {availableSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addValues(suggestion)}
              className={cn(
                'rounded-md border border-dashed border-white/10 px-2 py-0.5 text-[11px] text-muted transition',
                'hover:border-brand-400/30 hover:bg-brand-400/5 hover:text-brand-200',
              )}
            >
              + {suggestion}
            </button>
          ))}
        </div>
      ) : null}
    </Field>
  );
}
