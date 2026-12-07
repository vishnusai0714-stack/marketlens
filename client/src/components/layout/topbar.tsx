import { Menu, Plus, Search } from 'lucide-react';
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
    <header className="sticky top-0 z-20 border-b border-line bg-canvas/95 backdrop-blur-xl">
      <div className="flex h-[72px] items-center gap-4 px-6 lg:px-10">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-full p-2 text-muted transition hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden">
          <Logo compact />
        </div>

        <nav
          aria-label="Breadcrumb"
          className="hidden items-center gap-3 font-mono text-[10px] tracking-[0.18em] uppercase sm:flex"
        >
          <span className="text-stone">Workspace</span>
          {crumbs.map((crumb, index) => (
            <span key={`${crumb}-${index}`} className="flex items-center gap-3">
              <span className="text-line-strong" aria-hidden="true">
                /
              </span>
              <span
                className={index === crumbs.length - 1 ? 'text-ink' : 'text-muted'}
                aria-current={index === crumbs.length - 1 ? 'page' : undefined}
              >
                {crumb}
              </span>
            </span>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <form onSubmit={onSubmit} className="relative hidden md:block" role="search">
            <Search
              className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-3.5 -translate-y-1/2 text-stone"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="SEARCH COMPETITORS"
              aria-label="Search competitors"
              className="h-9 w-44 border-0 border-b border-line-strong bg-transparent pr-10 pl-6 font-mono text-[10px] tracking-[0.14em] text-ink uppercase placeholder:text-stone focus:border-ink focus:outline-none lg:w-64"
            />
            <kbd className="pointer-events-none absolute top-1/2 right-0 hidden -translate-y-1/2 font-mono text-[9px] tracking-[0.1em] text-stone lg:block">
              ⌘K
            </kbd>
          </form>

          <Link
            to="/competitors"
            className="rounded-full p-2 text-muted transition hover:text-ink md:hidden"
            aria-label="Search competitors"
          >
            <Search className="h-4 w-4" />
          </Link>

          <Link
            to="/competitors/new"
            className={buttonStyles({ size: 'sm', className: 'hidden sm:inline-flex' })}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add competitor
          </Link>
          <Link
            to="/competitors/new"
            className={buttonStyles({ size: 'icon-sm', className: 'sm:hidden' })}
            aria-label="Add competitor"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>

          <div className="hidden h-6 w-px bg-line sm:block" aria-hidden="true" />

          <div
            className="hidden h-8 w-8 place-items-center border border-line-strong font-mono text-[9px] tracking-[0.1em] text-ink sm:grid"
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
