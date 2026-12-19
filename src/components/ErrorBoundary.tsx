import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected display error occurred.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('UI ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] px-5 text-[var(--text-primary)]">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-accent)] bg-[var(--bg-surface)] p-8 text-center">
            <AlertTriangle className="mx-auto mb-4 h-9 w-9 text-[var(--accent-gold)]" />
            <h1 className="font-display text-2xl font-semibold">Something went wrong</h1>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Please reload this view. If the problem continues, contact the school administrator.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[var(--accent-gold)] px-6 py-2.5 text-sm font-semibold text-[var(--accent-gold-contrast)] transition hover:bg-[var(--accent-gold-hover)]"
            >
              <RotateCcw className="h-4 w-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
