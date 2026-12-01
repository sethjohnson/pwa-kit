export interface FreshnessPayload {
    build: number | string;
    [key: string]: unknown;
}
export interface ReloadBannerStyle {
    bg?: string;
    color?: string;
    border?: string;
    buttonBg?: string;
    buttonColor?: string;
}
export interface ServiceWorkerOptions {
    url?: string;
    updateOnVisible?: boolean;
}
export interface ReloadBannerOptions<T extends FreshnessPayload = FreshnessPayload> {
    endpoint?: string;
    pollMs?: number;
    enabled?: boolean;
    message?: string;
    buttonLabel?: string;
    fetchFn?: typeof fetch;
    headers?: () => Record<string, string> | undefined;
    checkExtra?: (now: T, baseline: T) => string | null;
    onReload?: () => void | Promise<void>;
    serviceWorker?: ServiceWorkerOptions | false;
    style?: ReloadBannerStyle;
}
export interface ReloadBannerHandle {
    check: () => Promise<void>;
    notifyBuild: (build: number | string) => void;
    show: (message?: string) => void;
    dismiss: () => void;
    destroy: () => void;
}
export declare function installReloadBanner<T extends FreshnessPayload = FreshnessPayload>(options?: ReloadBannerOptions<T>): ReloadBannerHandle;
//# sourceMappingURL=reload.d.ts.map