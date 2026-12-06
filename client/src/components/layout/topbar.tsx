import { ChevronRight, Menu, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { buttonStyles } from '../ui/button';
import { Logo } from '../brand/logo';

function breadcrumbLabels(pathname: string): string[] {
  if (pathname === '/') return ['Overview'];

  const segments = pathname.split('/').filter(Boolean);
  return segments.map((segment, index) => {
    if (segment === 'competitors') return 'Competitors';
    if (segment === 'new') return 'New profile';
    if (segment === 'edit') return 'Edit';
    if (index === 1) return 'Profile';
    return segment.charAt(0).toUpperCase() + segment.slice(1);
  });
}

interface TopbarProps {
  onMenuClick: () => void;
}

export function Topbar({ onMenuClick }: TopbarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState('');
  const crumbs = breadcrumbLabels(location.pathname);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    const term = search.trim();
    navigate(term ? `/competitors?search=${encodeURIComponent(term)}` : '/competitors');
    setSearch('');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-canvas/75 backdrop-blur-xl">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-muted transition hover:bg-white/[0.05] hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden">
          <Logo compact />
        </div>

        <nav aria-label="Breadcrumb" className="hidden items-center gap-2 text-xs sm:flex">
          <span className="text-muted/60">Workspace</span>
          {crumbs.map((crumb, index) => (
            <span key={`${crumb}-${index}`} className="flex items-center gap-2">
              <ChevronRight className="h-3 w-3 text-muted/35" aria-hidden="true" />
              <span
                className={
                  index === crumbs.length - 1 ? 'font-medium text-ink-soft' : 'text-muted/70'
                }
                aria-current={index === crumbs.length - 1 ? 'page' : undefined}
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <form onSubmit={onSubmit} className="relative hidden md:block" role="search">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search competitors…"
              aria-label="Search competitors"
              className="h-9 w-44 rounded-xl border border-line bg-white/[0.025] pr-12 pl-9 text-xs text-ink placeholder:text-muted/60 transition focus:border-brand-400/40 focus:bg-white/[0.04] focus:outline-none focus:ring-2 focus:ring-brand-400/10 lg:w-64"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[9px] font-medium text-muted/70 lg:block">
              ⌘K
            </kbd>
          </form>

          <Link
            to="/competitors"
            className="rounded-lg p-2 text-muted transition hover:bg-white/[0.05] hover:text-ink md:hidden"
            aria-label="Search competitors"
          >
            <Search className="h-4 w-4" />
          </Link>

          <Link
            to="/competitors/new"
            className={buttonStyles({ size: 'md', className: 'hidden sm:inline-flex' })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add competitor
          </Link>
          <Link
            to="/competitors/new"
            className={buttonStyles({ size: 'icon', className: 'sm:hidden' })}
            aria-label="Add competitor"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Link>

          <div className="mx-1 hidden h-6 w-px bg-white/[0.07] sm:block" aria-hidden="true" />

          <div
            className="hidden h-8 w-8 place-items-center rounded-lg border border-white/10 bg-gradient-to-br from-white/[0.08] to-white/[0.02] font-display text-[10px] font-semibold text-ink-soft sm:grid"
            title="BASIXERA TECH workspace"
            aria-label="BASIXERA TECH workspace"
          >
            BS
          </div>
        </div>
      </div>
    </header>
  );
}
