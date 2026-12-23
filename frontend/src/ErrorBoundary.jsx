import { Component } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { MarigoldLogo } from "./MarigoldLogo.jsx";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] w-full flex flex-col items-center justify-center p-6 text-center">
          <div className="glass-card rounded-[28px] p-8 sm:p-10 max-w-md w-full flex flex-col items-center gap-4">
            <MarigoldLogo size={40} className="opacity-90" />
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-warn px-2.5 py-1 rounded-full bg-warn-soft">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Unexpected Error</span>
            </div>
            <h2 className="font-serif text-3xl text-text leading-tight">
              Something went sideways.
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              Your session is ephemeral and nothing was written to disk. Reload
              the view to continue compressing with Marigold.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-2 inline-flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-6 py-2.5 rounded-full text-sm font-semibold transition-all cursor-pointer shadow-sm"
            >
              <RotateCcw className="w-4 h-4" />
              Try Again
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
