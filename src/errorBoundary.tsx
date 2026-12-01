import { Component, type ErrorInfo, type ReactNode } from "react";

export interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode | ((error: Error, reset: () => void) => ReactNode);
  onReset?: () => void;
  onError?: (error: Error, info: ErrorInfo) => void;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary caught error]:", error, info);
    this.props.onError?.(error, info);
  }

  reset = () => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  render() {
    if (this.state.error) {
      if (typeof this.props.fallback === "function") {
        return this.props.fallback(this.state.error, this.reset);
      }
      if (this.props.fallback) {
        return this.props.fallback;
      }
      return (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            height: "100%",
            width: "100%",
            background: "var(--pwa-error-bg, #09090b)",
            color: "var(--pwa-error-color, #f43f5e)",
            fontFamily: "var(--theme-font-mono, ui-monospace, monospace)",
            fontSize: "12px",
            gap: "12px",
            textAlign: "center",
          }}
        >
          <div style={{ fontWeight: 600, letterSpacing: "0.05em" }}>RENDER ERROR</div>
          <div style={{ color: "var(--pwa-error-muted, #a1a1aa)", maxWidth: "480px", wordBreak: "break-word" }}>
            {this.state.error.message}
          </div>
          <button
            type="button"
            onClick={this.reset}
            style={{
              padding: "6px 12px",
              background: "var(--pwa-error-btn-bg, #27272a)",
              color: "var(--pwa-error-btn-color, #f4f4f5)",
              border: "1px solid var(--pwa-error-btn-border, #3f3f46)",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "11px",
              fontFamily: "var(--theme-font-mono, ui-monospace, monospace)",
            }}
          >
            Reset View ↺
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
