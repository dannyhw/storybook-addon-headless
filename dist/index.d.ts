export { A as AnnounceInput, B as BroadcastAction, a as BroadcastEntry, b as BroadcastInput, C as Capability, D as DEFAULT_LAUNCH_TIMEOUT_MS, c as DEFAULT_RENDER_TIMEOUT_MS, H as HEARTBEAT_INTERVAL_MS, L as LaunchInput, d as LauncherInfo, M as MAX_LAUNCH_TIMEOUT_MS, e as MAX_RENDER_TIMEOUT_MS, O as OFFLINE_AFTER_MS, R as RUNTIMES_SERVICE_ID, f as RUNTIME_SERVICE_PREFIX, g as RenderInput, h as RenderResult, i as RuntimeInfo, j as RuntimeServiceDef, k as RuntimeState, l as RuntimesServiceDef, S as SetArgsInput, m as SetGlobalsInput, n as announceInputSchema, o as broadcastEntrySchema, p as broadcastInputSchema, q as capabilitySchema, r as launchInputSchema, s as launcherInfoSchema, t as makeRuntimeServiceDef, u as renderInputSchema, v as renderResultSchema, w as renderStatusSchema, x as routerRenderInputSchema, y as routerSetArgsInputSchema, z as routerSetGlobalsInputSchema, E as runtimeIdSchema, F as runtimeInfoSchema, G as runtimeServiceId, I as runtimesServiceDef, J as setArgsInputSchema, K as setGlobalsInputSchema } from './definitions-DEMbMX2N.js';
export { ConnectRuntimeOptions, ConnectedRuntime, RuntimeHandlers, StateReport, connectRuntime } from './client.js';
export { PreviewActions, PreviewHandlerOptions, createPreviewHandlers } from './preview-adapter.js';
import * as storybook_open_service from 'storybook/open-service';
import * as v from 'valibot';
export { ReconnectingTransport, ReconnectingTransportOptions, ResolvedEndpoint, SocketLike, createReconnectingTransport } from './transport.js';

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

export { createRuntimeToolset };
