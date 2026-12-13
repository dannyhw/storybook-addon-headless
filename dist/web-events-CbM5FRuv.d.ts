/** Shared by the preview (web.ts) and the manager (manager.tsx); no other imports, so the manager bundle stays small. */
type WebRuntimeOptions = {
    /** Standalone `iframe.html` pages become runtimes. Default true. */
    standalone?: boolean;
    /**
     * Previews inside a Storybook UI tab: `false` never, `'opt-in'` (default) when the user turns
     * it on in the toolbar or opens the UI with `?headless=1`, `true` always.
     */
    manager?: boolean | 'opt-in';
};
declare const WEB_EVENTS: {
    /** preview → manager: the preview is up and asks whether agent control is on. */
    readonly hello: "storybook-addon-headless/web/hello";
    /** manager → preview: turn agent control on or off. */
    readonly control: "storybook-addon-headless/web/control";
    /** preview → manager: what the runtime is now, for the toolbar. */
    readonly status: "storybook-addon-headless/web/status";
};
type WebRuntimeStatus = {
    runtimeId: string;
    state: 'connecting' | 'online' | 'paused' | 'error';
    error?: string;
};

export { type WebRuntimeOptions as W, WEB_EVENTS as a, type WebRuntimeStatus as b };
