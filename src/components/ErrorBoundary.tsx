import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let message = error.message || 'An unexpected issue occurred.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
      if (parsed && parsed.error) {
        message = parsed.error.includes('Missing or insufficient permissions')
          ? 'Your account does not have permission for this action. Please sign in with a verified Google account.'
          : parsed.error;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Vedastro ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--c-bg)] px-6 py-16 text-[var(--c-ink)]">
          <div className="max-w-md rounded-2xl border border-[var(--c-line-gold)] bg-[var(--c-surface)] p-7 text-center shadow-[var(--c-shadow)]">
            <h2 className="font-display text-3xl text-[var(--c-gold)]">Temporary Alignment Pause</h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--c-body)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-[#F5D78A] to-[#C89A3E] px-5 py-2.5 text-xs font-semibold text-[#1E1404]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reload Vedastro
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
