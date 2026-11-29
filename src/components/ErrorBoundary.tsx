import React from "react";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  declare state: ErrorBoundaryState;
  declare props: { children: React.ReactNode };

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "Unexpected rendering error.",
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("Application ErrorBoundary caught error:", error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0C0C0C] text-[#E5E5E5] flex items-center justify-center p-6">
          <div className="max-w-md w-full border border-[#222] bg-[#111] rounded-lg p-8 text-center">
            <p className="text-[10px] font-mono uppercase tracking-[0.3em] text-[#D4AF37] mb-3">
              XPR Studio • Recovery Mode
            </p>
            <h1 className="text-2xl font-serif italic mb-3">
              Something went wrong
            </h1>
            <p className="text-xs text-white/60 mb-6 leading-relaxed">
              The interface encountered a runtime exception and could not render cleanly.
            </p>
            <button
              type="button"
              onClick={this.handleReload}
              className="text-[10px] uppercase tracking-[0.2em] px-6 py-3 bg-[#D4AF37] text-black font-bold rounded hover:bg-white transition-colors"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
