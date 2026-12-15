import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Ralat tidak dijangka telah berlaku.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-surface-container-lowest border border-error/30 rounded-xl p-6 space-y-4">
            <div className="inline-flex items-center gap-2 bg-error-container text-on-error-container px-3 py-1 rounded-lg text-xs font-semibold">
              <span className="material-symbols-outlined text-[16px]">error</span>
              <span>Ralat Aplikasi</span>
            </div>
            <h1 className="font-display text-xl font-bold text-on-surface">
              Tidak dapat memproses operasi
            </h1>
            <p className="text-sm text-on-surface-variant leading-relaxed break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[48px] bg-primary hover:bg-primary-container text-on-primary rounded-lg font-semibold text-sm transition-colors cursor-pointer"
            >
              Muat Semula Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
