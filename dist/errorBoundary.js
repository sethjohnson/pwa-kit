import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Component } from "react";
export class ErrorBoundary extends Component {
    state = { error: null };
    static getDerivedStateFromError(error) {
        return { error };
    }
    componentDidCatch(error, info) {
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
            return (_jsxs("div", { style: {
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
                }, children: [_jsx("div", { style: { fontWeight: 600, letterSpacing: "0.05em" }, children: "RENDER ERROR" }), _jsx("div", { style: { color: "var(--pwa-error-muted, #a1a1aa)", maxWidth: "480px", wordBreak: "break-word" }, children: this.state.error.message }), _jsx("button", { type: "button", onClick: this.reset, style: {
                            padding: "6px 12px",
                            background: "var(--pwa-error-btn-bg, #27272a)",
                            color: "var(--pwa-error-btn-color, #f4f4f5)",
                            border: "1px solid var(--pwa-error-btn-border, #3f3f46)",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontFamily: "var(--theme-font-mono, ui-monospace, monospace)",
                        }, children: "Reset View \u21BA" })] }));
        }
        return this.props.children;
    }
}
//# sourceMappingURL=errorBoundary.js.map