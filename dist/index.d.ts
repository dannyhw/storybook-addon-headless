export { A as AnnounceInput, B as BroadcastAction, d as BroadcastEntry, e as BroadcastInput, C as Capability, D as DEFAULT_LAUNCH_TIMEOUT_MS, f as DEFAULT_RENDER_TIMEOUT_MS, H as HEARTBEAT_INTERVAL_MS, L as LaunchInput, g as LauncherInfo, M as MAX_LAUNCH_TIMEOUT_MS, h as MAX_RENDER_TIMEOUT_MS, O as OFFLINE_AFTER_MS, i as RUNTIMES_SERVICE_ID, j as RUNTIME_SERVICE_PREFIX, R as RenderInput, a as RenderResult, k as RuntimeInfo, l as RuntimeServiceDef, c as RuntimeState, m as RuntimesServiceDef, S as SetArgsInput, b as SetGlobalsInput, n as announceInputSchema, o as broadcastEntrySchema, p as broadcastInputSchema, q as capabilitySchema, r as launchInputSchema, s as launcherInfoSchema, t as makeRuntimeServiceDef, u as renderInputSchema, v as renderResultSchema, w as renderStatusSchema, x as routerRenderInputSchema, y as routerSetArgsInputSchema, z as routerSetGlobalsInputSchema, E as runtimeIdSchema, F as runtimeInfoSchema, G as runtimeServiceId, I as runtimesServiceDef, J as setArgsInputSchema, K as setGlobalsInputSchema } from './definitions-DEXPbTIX.js';
import { ConnectedRuntime } from './client.js';
export { ConnectRuntimeOptions, RuntimeHandlers, RuntimePausedError, StateReport, connectRuntime } from './client.js';
export { PreviewActions, PreviewHandlerOptions, createPreviewHandlers } from './preview-adapter.js';
import * as storybook_open_service from 'storybook/open-service';
import * as v from 'valibot';
export { ReconnectingTransport, ReconnectingTransportOptions, ResolvedEndpoint, SocketLike, createReconnectingTransport } from './transport.js';
import { W as WebRuntimeOptions } from './web-events-CbM5FRuv.js';
export { a as WEB_EVENTS, b as WebRuntimeStatus } from './web-events-CbM5FRuv.js';

declare const createRuntimeToolset: () => storybook_open_service.ToolsetDefinition<"runtime", {
    readonly list: {
        readonly title: "List runtimes";
        readonly description: "Lists the runtimes connected to this Storybook, with what each can do.";
        readonly input: v.StrictObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly handler: (input: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                runtimes: {
                    runtimeId: string;
                    platform: string;
                    name: string;
                    capabilities: string[];
                    stories: string[] | null;
                    online: boolean;
                    connectedAt: number;
                }[];
            };
            markdown: string;
        }>;
    };
    readonly launchers: {
        readonly title: "List launchers";
        readonly description: "Lists the launchers this Storybook can use to start a runtime from nothing (boot a simulator, build and open the app).";
        readonly input: v.StrictObjectSchema<{}, undefined>;
        readonly handler: (_input: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                launchers: {
                    id: string;
                    platforms: string[];
                    description: string;
                }[];
            };
            markdown: string;
        }>;
    };
    readonly launch: {
        readonly title: "Launch a runtime";
        readonly description: "Starts a runtime on a platform with a launcher and waits until it is connected and ready to render. Reuses an online runtime on that platform unless `fresh` is true. Can take minutes when the app has to be built.";
        readonly input: v.StrictObjectSchema<{
            readonly platform: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Platform to start, e.g. `ios`, `android`, `web`.">]>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly device: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Launcher-specific device: simulator UDID, emulator serial or AVD name.">]>, undefined>;
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>]>, undefined>;
        }, undefined>;
        readonly handler: (input: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                runtime: {
                    runtimeId: string;
                    platform: string;
                    name: string;
                    capabilities: string[];
                    stories: string[] | null;
                    online: boolean;
                    connectedAt: number;
                };
                launcherId: string | null;
                reused: boolean;
                detail: string | undefined;
            };
            markdown: string;
        }>;
    };
    readonly wait: {
        readonly title: "Wait for a runtime";
        readonly description: "Waits until a runtime (by id or platform, or any) is online, e.g. after the user opened the app.";
        readonly input: v.StrictObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>]>, undefined>;
        }, undefined>;
        readonly handler: (input: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                runtime: {
                    runtimeId: string;
                    platform: string;
                    name: string;
                    capabilities: string[];
                    stories: string[] | null;
                    online: boolean;
                    connectedAt: number;
                };
            };
            markdown: string;
        }>;
    };
    readonly render: {
        readonly title: "Render a story on a runtime";
        readonly description: "Shows a story on one runtime, or on several at once with `all`, `runtimeIds` or `platform`, optionally with args and globals, and waits until it has rendered. Returns the status and timing per runtime.";
        readonly input: v.StrictObjectSchema<{
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            readonly all: v.OptionalSchema<v.SchemaWithPipe<readonly [v.BooleanSchema<undefined>, v.DescriptionAction<boolean, "Run on every online runtime (narrow it with `platform`).">]>, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.SchemaWithPipe<readonly [v.UnionSchema<[v.ArraySchema<v.StringSchema<undefined>, undefined>, v.StringSchema<undefined>], undefined>, v.DescriptionAction<string | string[], "Run on these runtimes, from `runtime list`: a list, or ids separated by commas.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Run on every online runtime on this platform, e.g. `ios` or `android`.">]>, undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Which runtime, from `runtime list`. Optional when exactly one is online.">]>, undefined>;
        }, undefined>;
        readonly handler: ({ runtimeId: id, all, runtimeIds, platform, ...input }: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                results: {
                    runtimeId: string;
                    ok: boolean;
                    result?: unknown;
                    error?: string | undefined;
                }[];
            };
            markdown: string;
        } | {
            ok: boolean;
            data: {
                runtimeId: string;
                result: {
                    status: "rendered" | "errored" | "missing" | "timeout";
                    storyId: string;
                    durationMs: number;
                    error?: string | undefined;
                };
            };
            markdown: string;
        }>;
    };
    readonly setArgs: {
        readonly title: "Set args on a runtime";
        readonly description: "Updates args of the story a runtime shows (or storyId) and waits for the re-render. Use `all`, `runtimeIds` or `platform` to update several runtimes at once.";
        readonly input: v.StrictObjectSchema<{
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            readonly all: v.OptionalSchema<v.SchemaWithPipe<readonly [v.BooleanSchema<undefined>, v.DescriptionAction<boolean, "Run on every online runtime (narrow it with `platform`).">]>, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.SchemaWithPipe<readonly [v.UnionSchema<[v.ArraySchema<v.StringSchema<undefined>, undefined>, v.StringSchema<undefined>], undefined>, v.DescriptionAction<string | string[], "Run on these runtimes, from `runtime list`: a list, or ids separated by commas.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Run on every online runtime on this platform, e.g. `ios` or `android`.">]>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Which runtime, from `runtime list`. Optional when exactly one is online.">]>, undefined>;
        }, undefined>;
        readonly handler: ({ runtimeId: id, all, runtimeIds, platform, ...input }: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                results: {
                    runtimeId: string;
                    ok: boolean;
                    result?: unknown;
                    error?: string | undefined;
                }[];
            };
            markdown: string;
        } | {
            ok: boolean;
            data: {
                runtimeId: string;
                result: {
                    status: "rendered" | "errored" | "missing" | "timeout";
                    storyId: string;
                    durationMs: number;
                    error?: string | undefined;
                };
            };
            markdown: string;
        }>;
    };
    readonly setGlobals: {
        readonly title: "Set globals on a runtime";
        readonly description: "Updates globals (theme, locale, ...) on one runtime, or on several at once with `all`, `runtimeIds` or `platform`.";
        readonly input: v.StrictObjectSchema<{
            readonly all: v.OptionalSchema<v.SchemaWithPipe<readonly [v.BooleanSchema<undefined>, v.DescriptionAction<boolean, "Run on every online runtime (narrow it with `platform`).">]>, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.SchemaWithPipe<readonly [v.UnionSchema<[v.ArraySchema<v.StringSchema<undefined>, undefined>, v.StringSchema<undefined>], undefined>, v.DescriptionAction<string | string[], "Run on these runtimes, from `runtime list`: a list, or ids separated by commas.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Run on every online runtime on this platform, e.g. `ios` or `android`.">]>, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Which runtime, from `runtime list`. Optional when exactly one is online.">]>, undefined>;
        }, undefined>;
        readonly handler: ({ runtimeId: id, all, runtimeIds, platform, ...input }: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                results: {
                    runtimeId: string;
                    ok: boolean;
                    result?: unknown;
                    error?: string | undefined;
                }[];
            };
            markdown: string;
        } | {
            ok: boolean;
            data: {
                globals: {
                    [x: string]: unknown;
                };
                runtimeId: string;
            };
            markdown: string;
        }>;
    };
    readonly state: {
        readonly title: "Get runtime state";
        readonly description: "What one runtime currently shows: story, args, globals and render phase. Use `all`, `runtimeIds` or `platform` to read several.";
        readonly input: v.StrictObjectSchema<{
            readonly all: v.OptionalSchema<v.SchemaWithPipe<readonly [v.BooleanSchema<undefined>, v.DescriptionAction<boolean, "Run on every online runtime (narrow it with `platform`).">]>, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.SchemaWithPipe<readonly [v.UnionSchema<[v.ArraySchema<v.StringSchema<undefined>, undefined>, v.StringSchema<undefined>], undefined>, v.DescriptionAction<string | string[], "Run on these runtimes, from `runtime list`: a list, or ids separated by commas.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Run on every online runtime on this platform, e.g. `ios` or `android`.">]>, undefined>;
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.DescriptionAction<string, "Which runtime, from `runtime list`. Optional when exactly one is online.">]>, undefined>;
        }, undefined>;
        readonly handler: ({ runtimeId: id, all, runtimeIds, platform }: any, ctx: storybook_open_service.ToolsetCtx) => Promise<{
            ok: boolean;
            data: {
                results: {
                    runtimeId: string;
                    ok: boolean;
                    result?: unknown;
                    error?: string | undefined;
                }[];
            };
            markdown: string;
        } | {
            ok: boolean;
            data: {
                storyId: string | null;
                args: {
                    [x: string]: unknown;
                };
                globals: {
                    [x: string]: unknown;
                };
                phase: string | null;
                error: string | null;
                updatedAt: number;
                runtimeId: string;
            };
            markdown: string;
        }>;
    };
}>;

type ChannelLike = {
    on: (event: string, listener: (...args: any[]) => void) => void;
    off: (event: string, listener: (...args: any[]) => void) => void;
    emit: (event: string, ...args: any[]) => void;
};
/** The parts of PreviewWithSelection the runtime uses. */
type PreviewLike = {
    ready: () => Promise<unknown>;
    currentSelection?: {
        storyId?: string;
    };
    onSetCurrentStory: (selection: {
        storyId: string;
        viewMode?: string;
    }) => unknown;
    onUpdateArgs: (input: {
        storyId: string;
        updatedArgs: Record<string, unknown>;
    }) => unknown;
    onUpdateGlobals: (input: {
        globals: Record<string, unknown>;
    }) => unknown;
    onForceRemount: (input: {
        storyId: string;
    }) => unknown;
    storyStoreValue?: {
        storyIndex?: {
            entries?: Record<string, {
                type?: string;
            }>;
        };
    };
};
type WebRuntimeDeps = {
    preview: PreviewLike;
    channel: ChannelLike;
    registerService: (definition: any, registration?: any) => any;
    /** Inside a Storybook UI (the page has a parent frame). */
    embedded: boolean;
    /** Per-tab storage for a stable runtime id (sessionStorage in a browser). */
    storage?: {
        getItem: (key: string) => string | null;
        setItem: (key: string, value: string) => void;
    };
    userAgent?: string;
    /** Page path, for the runtime's name. */
    path?: string;
    options?: WebRuntimeOptions;
    heartbeatMs?: number;
    log?: (...args: unknown[]) => void;
};
/** `headless-chrome`, `chrome`, `firefox`, `safari`, `edge` or `browser`, from a user agent. */
declare function browserName(userAgent?: string): string;
/**
 * A runtime id that stays the same across reloads of one tab and differs between tabs, so the dev
 * server (which never unregisters a runtime's service) does not collect one per page load.
 */
declare function webRuntimeId(deps: Pick<WebRuntimeDeps, 'storage' | 'userAgent' | 'embedded'>, random?: () => number): string;
type WebRuntime = {
    runtimeId: string;
    /** standalone or manager, or null when this page does not become a runtime. */
    mode: 'standalone' | 'manager';
    setEnabled: (enabled: boolean) => Promise<void>;
    readonly runtime: ConnectedRuntime | undefined;
    dispose: () => void;
};
/**
 * Starts the web runtime for this page, or returns undefined when the options leave it out. In
 * manager mode it waits for the manager to turn it on.
 */
declare function startWebRuntime(deps: WebRuntimeDeps): WebRuntime | undefined;

export { ConnectedRuntime, type WebRuntime, type WebRuntimeDeps, WebRuntimeOptions, browserName, createRuntimeToolset, startWebRuntime, webRuntimeId };
