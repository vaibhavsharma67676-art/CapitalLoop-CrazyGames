import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected interface error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('CAPITALLOOP UI ErrorBoundary caught error:', error, info.componentStack);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetHome = () => {
    // Keep current nested iframe path intact (never rewrite to '/')
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('room');
      url.searchParams.delete('roomId');
      url.searchParams.delete('code');
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // Fallback to simple reload in restricted iframes
    }
    window.location.reload();
  };

  override render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            background: '#0b0718',
            color: '#f8fafc',
          }}
        >
          <div
            className="panel-card"
            style={{
              maxWidth: 420,
              width: '100%',
              padding: 22,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <h2 style={{ margin: 0, fontSize: '1.2rem' }}>CAPITALLOOP Recovered From an Error</h2>
            <p style={{ margin: 0, fontSize: '0.84rem', color: '#fb7185' }}>
              {this.state.errorMessage}
            </p>
            <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.8 }}>
              Your active multiplayer match stays safe on the server. Reload to reconnect
              automatically.
            </p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 4 }}>
              <button type="button" className="btn btn-primary btn-sm" onClick={this.handleReload}>
                Reload &amp; Reconnect
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={this.handleResetHome}
              >
                Back to Menu
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
