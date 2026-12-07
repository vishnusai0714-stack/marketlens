import {
  AreaChart,
  Building2,
  FileBarChart2,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  Lightbulb,
  NotebookPen,
  TrendingUp,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { Logo } from '../brand/logo';

interface NavItem {
  label: string;
  to?: string;
  icon: LucideIcon;
  end?: boolean;
  soon?: boolean;
}

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Workspace',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, end: true },
      { label: 'Competitors', to: '/competitors', icon: Building2 },
      { label: 'Compare', to: '/compare', icon: GitCompareArrows },
      { label: 'Research', to: '/research', icon: NotebookPen },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'Market Intelligence', to: '/market-intelligence', icon: AreaChart },
      { label: 'Market Trends', to: '/market-trends', icon: TrendingUp },
      { label: 'Category Intelligence', to: '/category-intelligence', icon: FileBarChart2 },
      { label: 'Opportunities', to: '/opportunities', icon: Lightbulb },
      { label: 'Reports', to: '/reports', icon: FileText },
    ],
  },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-30 bg-black/80 transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-line bg-canvas transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-[72px] items-center justify-between border-b border-line px-6">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-muted transition hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-8">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-8">
              <p className="label-mono mb-3 px-6 text-stone">{group.label}</p>
              <div>
                {group.items.map((item) =>
                  item.soon || !item.to ? (
                    <div
                      key={item.label}
                      className="flex cursor-not-allowed items-center gap-3 border-l border-transparent px-6 py-3 font-mono text-[10px] tracking-[0.16em] text-stone/60 uppercase"
                      title="Available in a later phase"
                    >
                      <item.icon className="h-3.5 w-3.5" strokeWidth={1.25} aria-hidden="true" />
                      <span>{item.label}</span>
                      <span className="ml-auto text-[9px]">Soon</span>
                    </div>
                  ) : (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'group flex items-center gap-3 border-l px-6 py-3 font-mono text-[10px] tracking-[0.16em] uppercase transition-colors duration-200',
                          isActive
                            ? 'border-ink text-ink'
                            : 'border-transparent text-muted hover:border-line-strong hover:text-ink',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon
                            className={cn(
                              'h-3.5 w-3.5 transition-colors',
                              isActive ? 'text-ink' : 'text-stone group-hover:text-ink',
                            )}
                            strokeWidth={1.25}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-line p-6">
          <p className="label-mono text-stone">Phase 02</p>
          <p className="mt-2 font-display text-[15px] leading-tight text-ink">
            Market intelligence
          </p>
          <div className="mt-4 h-px w-full bg-line">
            <div className="h-px w-2/5 bg-ink" />
          </div>
          <p className="mt-3 font-sans text-[13px] leading-6 text-stone">
            Profiles, comparison and reporting foundations.
          </p>

          <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
            <div className="grid h-8 w-8 place-items-center border border-line-strong font-mono text-[9px] tracking-[0.1em] text-ink">
              BS
            </div>
            <div className="min-w-0">
              <p className="truncate font-mono text-[9px] tracking-[0.16em] text-ink-soft uppercase">
                BASIXERA TECH
              </p>
              <p className="font-mono text-[9px] tracking-[0.16em] text-stone uppercase">
                MarketLens v0.1
              </p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
