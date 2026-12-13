import { C as Capability, g as RenderInput, h as RenderResult, S as SetArgsInput, m as SetGlobalsInput, k as RuntimeState } from './definitions-DEMbMX2N.js';
import 'storybook/open-service';
import 'valibot';

/**
 * The runtime side: what a phone, a browser tab or a native app calls to plug into a headless
 * Storybook. It has no platform code and no Storybook import of its own: pass in `registerService`
 * from `storybook/preview-api` (after installing a channel connected to the dev server).
 */
type RuntimeHandlers = {
    render: (input: RenderInput) => Promise<RenderResult>;
    setArgs?: (input: SetArgsInput) => Promise<RenderResult>;
    setGlobals?: (input: SetGlobalsInput) => Promise<{
        globals: Record<string, unknown>;
    }>;
};
type StateReport = Partial<Omit<RuntimeState, 'updatedAt'>>;
type ConnectRuntimeOptions = {
    registerService: (definition: any, registration?: any) => any;
    runtimeId: string;
    platform: string;
    name?: string;
    capabilities?: Capability[];
    /** Story ids this runtime has bundled, so the router can reject unknown ids up front. */
    stories?: string[] | null;
    handlers: RuntimeHandlers;
    /** Subscribe to the runtime's own events and report what it shows. Returns an unsubscribe. */
    observe?: (report: (state: StateReport) => void) => (() => void) | void;
    heartbeatMs?: number;
    /** How long to keep retrying the first announce while the dev server is not answering. */
    announceTimeoutMs?: number;
    onError?: (error: unknown) => void;
};
type ConnectedRuntime = {
    runtimeId: string;
    /** Resolves once the dev server has accepted the first announce. */
    ready: Promise<void>;
    report: (state: StateReport) => void;
    /** Announces again now, e.g. after the transport reconnected to a restarted dev server. */
    announceNow: () => Promise<void>;
    /** Replaces the bundled story list (after hot reload) and announces it. */
    updateStories: (stories: string[] | null) => Promise<void>;
    stop: () => void;
};
/**
 * Service state must be plain data: open-service snapshots it with `structuredClone`, which throws
 * on functions. Story args often hold functions (`fn()` spies, callbacks, elements), so they are
 * replaced with a description, and cycles are cut.
 */
declare function toPlainData(value: unknown, depth?: number, seen?: WeakSet<object>): unknown;
declare function connectRuntime(options: ConnectRuntimeOptions): ConnectedRuntime;

export { type ConnectRuntimeOptions, type ConnectedRuntime, type RuntimeHandlers, type StateReport, connectRuntime, toPlainData };
