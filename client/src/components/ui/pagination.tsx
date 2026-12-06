import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { PaginationMeta } from '../../lib/types';
import { cn } from '../../lib/utils';
import { Button } from './button';

function pageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 6) return Array.from({ length: total }, (_, index) => index + 1);

  const pages = new Set<number>([1, total, current - 1, current, current + 1]);
  if (current <= 3) [2, 3, 4].forEach((page) => pages.add(page));
  if (current >= total - 2) [total - 3, total - 2, total - 1].forEach((page) => pages.add(page));

  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const result: (number | 'ellipsis')[] = [];

  sorted.forEach((page, index) => {
    const previous = sorted[index - 1];
    if (previous !== undefined && page - previous > 1) result.push('ellipsis');
    result.push(page);
  });

  return result;
}

interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
}

export function Pagination({ meta, onPageChange }: PaginationProps) {
  if (meta.totalPages <= 1) return null;

  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Pagination">
      <Button
        variant="secondary"
        size="sm"
        onClick={() => onPageChange(meta.page - 1)}
        disabled={!meta.hasPreviousPage}
      >
        <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Previous</span>
      </Button>

      <div className="hidden items-center gap-1 sm:flex">
        {pageNumbers(meta.page, meta.totalPages).map((page, index) =>
          page === 'ellipsis' ? (
            <span key={`ellipsis-${index}`} className="px-2 text-xs text-muted" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-current={page === meta.page ? 'page' : undefined}
              className={cn(
                'h-8 min-w-8 rounded-lg px-2 text-xs font-medium transition-colors',
                page === meta.page
                  ? 'bg-brand-400/15 text-brand-200 ring-1 ring-brand-400/25'
                  : 'text-muted hover:bg-white/[0.05] hover:text-ink',
              )}
            >
              {page}
            </button>
          ),
        )}
      </div>

      <p className="text-xs text-muted sm:hidden">
        Page {meta.page} of {meta.totalPages}
      </p>

      <Button
        variant="secondary"
        size="sm"
        onClick={() => onPageChange(meta.page + 1)}
        disabled={!meta.hasNextPage}
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Button>
    </nav>
  );
}
