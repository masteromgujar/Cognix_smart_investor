import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
          <div className="glass p-8 rounded-lg max-w-2xl w-full">
            <div className="flex items-center gap-4 mb-4">
              <AlertTriangle className="w-12 h-12 text-red-400" />
              <h1 className="text-2xl font-bold text-white">Something went wrong</h1>
            </div>
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 mb-4">
              <p className="text-red-300 font-mono text-sm">
                {this.state.error?.message || 'An unknown error occurred'}
              </p>
            </div>
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-4 py-2 bg-primary-500 hover:bg-primary-600 text-white rounded-lg transition-colors"
            >
              Reload Page
            </button>
            <details className="mt-4">
              <summary className="text-gray-400 cursor-pointer">Error Details</summary>
              <pre className="mt-2 text-xs text-gray-500 overflow-auto bg-black/20 p-4 rounded">
                {this.state.error?.stack}
              </pre>
            </details>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;

