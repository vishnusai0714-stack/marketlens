import {
  Building2,
  FileBarChart2,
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
      { label: 'Research', icon: NotebookPen, soon: true },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'Trends', icon: TrendingUp, soon: true },
      { label: 'Opportunities', icon: Lightbulb, soon: true },
      { label: 'Reports', icon: FileBarChart2, soon: true },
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
          'fixed inset-0 z-30 bg-canvas/70 backdrop-blur-sm transition-opacity duration-300 lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col border-r border-white/[0.06] bg-surface/80 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.05] px-5">
          <Logo />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted transition hover:bg-white/5 hover:text-ink lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-6">
              <p className="mb-2 px-3 text-[10px] font-semibold tracking-[0.16em] text-muted/60 uppercase">
                {group.label}
              </p>
              <div className="space-y-1">
                {group.items.map((item) =>
                  item.soon || !item.to ? (
                    <div
                      key={item.label}
                      className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted/45"
                      title="Available in a later phase"
                    >
                      <item.icon
                        className="h-[17px] w-[17px]"
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                      <span>{item.label}</span>
                      <span className="ml-auto rounded border border-white/[0.07] px-1.5 py-0.5 text-[9px] font-medium tracking-wide text-muted/50 uppercase">
                        Soon
                      </span>
                    </div>
                  ) : (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn(
                          'group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all duration-200',
                          isActive
                            ? 'bg-brand-400/[0.08] text-ink ring-1 ring-brand-400/15'
                            : 'text-muted hover:bg-white/[0.04] hover:text-ink',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <span
                            className={cn(
                              'absolute top-1/2 left-0 h-4 w-[2px] -translate-y-1/2 rounded-r-full bg-brand-400 transition-opacity',
                              isActive ? 'opacity-100' : 'opacity-0',
                            )}
                            aria-hidden="true"
                          />
                          <item.icon
                            className={cn(
                              'h-[17px] w-[17px] transition-colors',
                              isActive ? 'text-brand-300' : 'text-muted group-hover:text-ink-soft',
                            )}
                            strokeWidth={1.7}
                            aria-hidden="true"
                          />
                          <span>{item.label}</span>
                          {isActive ? (
                            <span
                              className="ml-auto h-1.5 w-1.5 rounded-full bg-brand-400 shadow-[0_0_8px_rgba(79,227,193,0.7)]"
                              aria-hidden="true"
                            />
                          ) : null}
                        </>
                      )}
                    </NavLink>
                  ),
                )}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-3 border-t border-white/[0.05] p-3">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[9px] font-semibold tracking-[0.16em] text-muted/70 uppercase">
                Phase 02
              </span>
              <span className="flex items-center gap-1.5 text-[10px] font-medium text-brand-300">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-400 shadow-[0_0_6px_rgba(79,227,193,0.8)]" />
                Live
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-ink-soft">Market intelligence</p>
            <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div className="h-full w-2/5 rounded-full bg-gradient-to-r from-brand-500 to-brand-300" />
            </div>
            <p className="mt-2 text-[10px] leading-4 text-muted">
              Profiles, comparison and reporting foundations.
            </p>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl px-2 py-1.5">
            <div className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] font-display text-[10px] font-semibold text-ink-soft">
              BS
            </div>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-ink-soft">BASIXERA TECH</p>
              <p className="text-[10px] text-muted/70">MarketLens v0.1</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
