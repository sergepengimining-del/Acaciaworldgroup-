import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Erreur applicative:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4 shadow-sm">
            <h1 className="text-xl font-bold text-navy-900">Une erreur est survenue</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Le chargement de la page a été interrompu. Rechargez la page pour reprendre normalement.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center min-h-[42px] px-5 text-sm font-semibold text-white bg-navy-900 hover:bg-royal-700 rounded-md"
            >
              Recharger le site
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
