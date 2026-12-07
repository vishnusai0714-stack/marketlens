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
        <div className="w-full max-w-md border border-line-strong p-10 text-center">
          <div className="mx-auto mb-6 grid h-12 w-12 place-items-center border border-warning-text/60 text-warning-text">
            <AlertTriangle className="h-4 w-4" strokeWidth={1.2} />
          </div>
          <h1 className="font-display text-[26px] leading-[1.2] text-ink">
            The workspace hit an error
          </h1>
          <p className="mt-4 font-sans text-[15px] leading-7 text-muted">
            Your data is safe. Reload the page to continue; if the problem persists, check the API
            connection.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-8 inline-flex h-11 items-center justify-center rounded-full border border-white/70 px-7 font-mono text-[10px] tracking-[0.22em] text-ink uppercase transition hover:bg-white/10"
          >
            Reload MarketLens
          </button>
        </div>
      </div>
    );
  }
}
