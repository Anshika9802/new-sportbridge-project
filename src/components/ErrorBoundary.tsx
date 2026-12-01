import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'An unexpected application error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('SportBridge ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      let friendly = this.state.message;
      if (friendly.startsWith('{') && friendly.includes('operationType')) {
        try {
          const parsed = JSON.parse(friendly) as { error?: string; operationType?: string; path?: string };
          friendly = `Permission or database error (${parsed.operationType ?? 'read'} on ${parsed.path ?? 'record'}): ${parsed.error ?? 'Access denied'}`;
        } catch {
          // keep original message
        }
      }
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-8">
            <p className="text-xs font-semibold tracking-wider text-rose-700 uppercase">
              Application Recovery
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[#0B162C]">
              Something interrupted your session
            </h1>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed break-words">{friendly}</p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-[#0B162C] text-white text-sm font-semibold rounded-lg hover:bg-[#132240] transition-colors"
              >
                Reload SportBridge AI
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
