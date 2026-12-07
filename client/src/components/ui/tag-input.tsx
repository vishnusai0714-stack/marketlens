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
        <div className="mb-1 flex flex-wrap gap-2">
          {values.map((value) => (
            <span
              key={value}
              className="inline-flex items-center gap-2 rounded-full border border-line-strong px-3 py-1 font-mono text-[9px] tracking-[0.14em] text-ink-soft uppercase"
            >
              {value}
              <button
                type="button"
                onClick={() => remove(value)}
                className="text-stone transition hover:text-ink"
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
          className="pr-9"
          invalid={Boolean(localError ?? error)}
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => addValues(draft)}
          disabled={!draft.trim()}
          className="absolute top-1/2 right-0 grid h-8 w-8 -translate-y-1/2 place-items-center text-muted transition hover:text-ink disabled:opacity-30"
          aria-label={`Add ${label.toLowerCase()}`}
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {availableSuggestions.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="label-mono text-stone">Suggestions</span>
          {availableSuggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => addValues(suggestion)}
              className={cn(
                'rounded-full border border-line px-3 py-1 font-mono text-[9px] tracking-[0.14em] text-muted uppercase transition',
                'hover:border-line-strong hover:text-ink',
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
