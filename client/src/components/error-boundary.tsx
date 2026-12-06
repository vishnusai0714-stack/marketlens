import { AlertTriangle } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('MarketLens UI error', error, info);
  }

  override render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div className="grid min-h-screen place-items-center bg-canvas px-6">
        <div className="max-w-md rounded-2xl border border-white/10 bg-surface p-8 text-center shadow-panel">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl border border-rose-500/20 bg-rose-500/10 text-rose-300">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <h1 className="font-display text-xl font-semibold text-ink">The workspace hit an error</h1>
          <p className="mt-2 text-sm leading-6 text-muted">
            Your data is safe. Reload the page to continue; if the problem persists, check the API
            connection.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 inline-flex h-10 items-center justify-center rounded-xl bg-brand-400 px-5 text-sm font-semibold text-[#03130f] transition hover:bg-brand-300"
          >
            Reload MarketLens
          </button>
        </div>
      </div>
    );
  }
}
