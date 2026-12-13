import * as storybook_open_service from 'storybook/open-service';
import * as v from 'valibot';

/**
 * Two kinds of service make up a headless Storybook.
 *
 * - `headless/runtimes` (the router) is implemented on the dev server. It keeps the list of
 *   connected runtimes and forwards calls to one of them. Agents, the CLI and the manager only
 *   ever talk to the router: a client of the server channel cannot reach a device directly,
 *   because the server does not relay command invokes between its clients.
 * - `headless/runtime:<runtimeId>` exists once per runtime. The runtime (a phone, a browser tab,
 *   a native app) registers it with real handlers. The server registers the same id without
 *   handlers, so calling it on the server sends the call to that runtime and nowhere else. One
 *   id per runtime matters: when several runtimes implement the same command, every one of them
 *   runs it.
 */
declare const RUNTIMES_SERVICE_ID = "headless/runtimes";
declare const RUNTIME_SERVICE_PREFIX = "headless/runtime:";
declare const runtimeServiceId: (runtimeId: string) => string;
/** How long a runtime may stay silent before the router reports it offline. */
declare const HEARTBEAT_INTERVAL_MS = 5000;
declare const OFFLINE_AFTER_MS = 15000;
declare const DEFAULT_RENDER_TIMEOUT_MS = 15000;
declare const MAX_RENDER_TIMEOUT_MS = 120000;
declare const runtimeIdSchema: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
declare const capabilitySchema: v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>;
type Capability = v.InferOutput<typeof capabilitySchema>;
declare const renderInputSchema: v.StrictObjectSchema<{
    readonly storyId: v.StringSchema<undefined>;
    readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
    readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
    readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
}, undefined>;
type RenderInput = v.InferOutput<typeof renderInputSchema>;
declare const renderStatusSchema: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
declare const renderResultSchema: v.ObjectSchema<{
    readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
    readonly storyId: v.StringSchema<undefined>;
    readonly durationMs: v.NumberSchema<undefined>;
    readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
}, undefined>;
type RenderResult = v.InferOutput<typeof renderResultSchema>;
declare const setArgsInputSchema: v.StrictObjectSchema<{
    readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
}, undefined>;
type SetArgsInput = v.InferOutput<typeof setArgsInputSchema>;
declare const setGlobalsInputSchema: v.StrictObjectSchema<{
    readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
}, undefined>;
type SetGlobalsInput = v.InferOutput<typeof setGlobalsInputSchema>;
type RuntimeState = {
    storyId: string | null;
    args: Record<string, unknown>;
    globals: Record<string, unknown>;
    phase: string | null;
    error: string | null;
    updatedAt: number;
};
/** The per-runtime service. Handlers are supplied at registration, by the runtime only. */
declare const makeRuntimeServiceDef: (runtimeId: string) => storybook_open_service.ServiceDefinition<RuntimeState, {
    readonly state: storybook_open_service.QueryDefinition<RuntimeState, v.VoidSchema<undefined>, v.ObjectSchema<{
        readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
        readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
        readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
        readonly updatedAt: v.NumberSchema<undefined>;
    }, undefined>, {
        readonly render: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.ObjectSchema<{
            readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        }, undefined>;
    }, {
        readonly render: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly state: v.VoidSchema<undefined>;
    }, {
        readonly state: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"state\" has internal: true but must be prefixed with \"_\"";
    });
} & {
    readonly state: {
        output: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    };
}, {
    readonly render: storybook_open_service.CommandDefinition<RuntimeState, v.StrictObjectSchema<{
        readonly storyId: v.StringSchema<undefined>;
        readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
        readonly storyId: v.StringSchema<undefined>;
        readonly durationMs: v.NumberSchema<undefined>;
        readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    }, undefined>, {
        readonly render: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.ObjectSchema<{
            readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        }, undefined>;
    }, {
        readonly render: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly state: v.VoidSchema<undefined>;
    }, {
        readonly state: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"render\" has internal: true but must be prefixed with \"_\"";
    });
    readonly setArgs: storybook_open_service.CommandDefinition<RuntimeState, v.StrictObjectSchema<{
        readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
        readonly storyId: v.StringSchema<undefined>;
        readonly durationMs: v.NumberSchema<undefined>;
        readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    }, undefined>, {
        readonly render: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.ObjectSchema<{
            readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        }, undefined>;
    }, {
        readonly render: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly state: v.VoidSchema<undefined>;
    }, {
        readonly state: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"setArgs\" has internal: true but must be prefixed with \"_\"";
    });
    readonly setGlobals: storybook_open_service.CommandDefinition<RuntimeState, v.StrictObjectSchema<{
        readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>, {
        readonly render: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.ObjectSchema<{
            readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        }, undefined>;
    }, {
        readonly render: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly state: v.VoidSchema<undefined>;
    }, {
        readonly state: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"setGlobals\" has internal: true but must be prefixed with \"_\"";
    });
    readonly reportState: storybook_open_service.CommandDefinition<RuntimeState, v.ObjectSchema<{
        readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
    }, undefined>, v.VoidSchema<undefined>, {
        readonly render: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.ObjectSchema<{
            readonly storyId: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly phase: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly error: v.OptionalSchema<v.NullableSchema<v.StringSchema<undefined>, undefined>, undefined>;
        }, undefined>;
    }, {
        readonly render: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly reportState: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly state: v.VoidSchema<undefined>;
    }, {
        readonly state: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"reportState\" has internal: true but must be prefixed with \"_\"";
    });
} & {
    readonly render: {
        output: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    };
    readonly setArgs: {
        output: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    };
    readonly setGlobals: {
        output: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
    };
    readonly reportState: {
        output: v.VoidSchema<undefined>;
    };
}, string>;
type RuntimeServiceDef = ReturnType<typeof makeRuntimeServiceDef>;
declare const runtimeInfoSchema: v.ObjectSchema<{
    readonly runtimeId: v.StringSchema<undefined>;
    readonly platform: v.StringSchema<undefined>;
    readonly name: v.StringSchema<undefined>;
    readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
    /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
    readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
    readonly online: v.BooleanSchema<undefined>;
    readonly connectedAt: v.NumberSchema<undefined>;
}, undefined>;
type RuntimeInfo = v.InferOutput<typeof runtimeInfoSchema>;
declare const announceInputSchema: v.ObjectSchema<{
    readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
    readonly platform: v.StringSchema<undefined>;
    readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
    readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
}, undefined>;
type AnnounceInput = v.InferOutput<typeof announceInputSchema>;
declare const MAX_LAUNCH_TIMEOUT_MS: number;
declare const DEFAULT_LAUNCH_TIMEOUT_MS: number;
declare const launcherInfoSchema: v.ObjectSchema<{
    readonly id: v.StringSchema<undefined>;
    readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
    readonly description: v.StringSchema<undefined>;
}, undefined>;
type LauncherInfo = v.InferOutput<typeof launcherInfoSchema>;
declare const launchInputSchema: v.ObjectSchema<{
    readonly platform: v.StringSchema<undefined>;
    readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
    readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    /** Start a new runtime even when one on this platform is already online. */
    readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
}, undefined>;
type LaunchInput = v.InferOutput<typeof launchInputSchema>;
declare const routerRenderInputSchema: v.ObjectSchema<{
    readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
} & {
    readonly storyId: v.StringSchema<undefined>;
    readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
    readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
    readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
}, undefined>;
declare const routerSetArgsInputSchema: v.ObjectSchema<{
    readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
} & {
    readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
}, undefined>;
declare const routerSetGlobalsInputSchema: v.ObjectSchema<{
    readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
} & {
    readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
}, undefined>;
declare const broadcastInputSchema: v.VariantSchema<"action", [v.ObjectSchema<{
    readonly input: v.StrictObjectSchema<{
        readonly storyId: v.StringSchema<undefined>;
        readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>;
    readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
    readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly action: v.LiteralSchema<"render", undefined>;
}, undefined>, v.ObjectSchema<{
    readonly input: v.StrictObjectSchema<{
        readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>;
    readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
    readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly action: v.LiteralSchema<"setArgs", undefined>;
}, undefined>, v.ObjectSchema<{
    readonly input: v.StrictObjectSchema<{
        readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>;
    readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
    readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly action: v.LiteralSchema<"setGlobals", undefined>;
}, undefined>, v.ObjectSchema<{
    readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
    readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    readonly action: v.LiteralSchema<"state", undefined>;
}, undefined>], undefined>;
type BroadcastInput = v.InferOutput<typeof broadcastInputSchema>;
type BroadcastAction = BroadcastInput['action'];
declare const broadcastEntrySchema: v.ObjectSchema<{
    readonly runtimeId: v.StringSchema<undefined>;
    /** False when the call threw, or a render or setArgs did not end `rendered`. */
    readonly ok: v.BooleanSchema<undefined>;
    /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
    readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
    readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
}, undefined>;
type BroadcastEntry = v.InferOutput<typeof broadcastEntrySchema>;
/** The router. Its handlers are supplied on the dev server only (see preset.ts). */
declare const runtimesServiceDef: storybook_open_service.ServiceDefinition<{
    runtimes: Record<string, RuntimeInfo>;
}, {
    readonly runtimes: storybook_open_service.QueryDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.VoidSchema<undefined>, v.ArraySchema<v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly platform: v.StringSchema<undefined>;
        readonly name: v.StringSchema<undefined>;
        readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
        readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
        readonly online: v.BooleanSchema<undefined>;
        readonly connectedAt: v.NumberSchema<undefined>;
    }, undefined>, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"runtimes\" has internal: true but must be prefixed with \"_\"";
    });
} & {
    readonly runtimes: {
        output: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    };
}, {
    readonly announce: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        readonly platform: v.StringSchema<undefined>;
        readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
        readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"announce\" has internal: true but must be prefixed with \"_\"";
    });
    readonly leave: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
    }, undefined>, v.VoidSchema<undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"leave\" has internal: true but must be prefixed with \"_\"";
    });
    readonly heartbeat: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
    }, undefined>, v.ObjectSchema<{
        readonly known: v.BooleanSchema<undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"heartbeat\" has internal: true but must be prefixed with \"_\"";
    });
    readonly list: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
    }, undefined>, v.ArraySchema<v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly platform: v.StringSchema<undefined>;
        readonly name: v.StringSchema<undefined>;
        readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
        readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
        readonly online: v.BooleanSchema<undefined>;
        readonly connectedAt: v.NumberSchema<undefined>;
    }, undefined>, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"list\" has internal: true but must be prefixed with \"_\"";
    });
    readonly render: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
    } & {
        readonly storyId: v.StringSchema<undefined>;
        readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
        readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly result: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"render\" has internal: true but must be prefixed with \"_\"";
    });
    readonly setArgs: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
    } & {
        readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly result: v.ObjectSchema<{
            readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
            readonly storyId: v.StringSchema<undefined>;
            readonly durationMs: v.NumberSchema<undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"setArgs\" has internal: true but must be prefixed with \"_\"";
    });
    readonly setGlobals: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
    } & {
        readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly result: v.ObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"setGlobals\" has internal: true but must be prefixed with \"_\"";
    });
    readonly state: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly result: v.ObjectSchema<{
            readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly updatedAt: v.NumberSchema<undefined>;
        }, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"state\" has internal: true but must be prefixed with \"_\"";
    });
    readonly broadcast: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.VariantSchema<"action", [v.ObjectSchema<{
        readonly input: v.StrictObjectSchema<{
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
        readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly action: v.LiteralSchema<"render", undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly input: v.StrictObjectSchema<{
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
        readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly action: v.LiteralSchema<"setArgs", undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly input: v.StrictObjectSchema<{
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
        readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly action: v.LiteralSchema<"setGlobals", undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
        readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly action: v.LiteralSchema<"state", undefined>;
    }, undefined>], undefined>, v.ObjectSchema<{
        readonly results: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            /** False when the call threw, or a render or setArgs did not end `rendered`. */
            readonly ok: v.BooleanSchema<undefined>;
            /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
            readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
            readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"broadcast\" has internal: true but must be prefixed with \"_\"";
    });
    readonly wait: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtimeId: v.StringSchema<undefined>;
        readonly platform: v.StringSchema<undefined>;
        readonly name: v.StringSchema<undefined>;
        readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
        readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
        readonly online: v.BooleanSchema<undefined>;
        readonly connectedAt: v.NumberSchema<undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"wait\" has internal: true but must be prefixed with \"_\"";
    });
    readonly launchers: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{}, undefined>, v.ArraySchema<v.ObjectSchema<{
        readonly id: v.StringSchema<undefined>;
        readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        readonly description: v.StringSchema<undefined>;
    }, undefined>, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"launchers\" has internal: true but must be prefixed with \"_\"";
    });
    readonly launch: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly platform: v.StringSchema<undefined>;
        readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
        readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        /** Start a new runtime even when one on this platform is already online. */
        readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
    }, undefined>, v.ObjectSchema<{
        readonly runtime: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
        readonly reused: v.BooleanSchema<undefined>;
        readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
    }, undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal?: false;
    } | {
        __internal_naming_error: "Operation \"launch\" has internal: true but must be prefixed with \"_\"";
    });
    readonly _markOffline: storybook_open_service.CommandDefinition<{
        runtimes: Record<string, RuntimeInfo>;
    }, v.ObjectSchema<{
        readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
    }, undefined>, v.VoidSchema<undefined>, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly capabilities: v.ArraySchema<v.PicklistSchema<["render", "args", "globals", "screenshot", "play"], undefined>, undefined>;
            readonly stories: v.OptionalSchema<v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>, undefined>;
        }, undefined>;
        readonly leave: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly runtimeId: v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>;
        }, undefined>;
        readonly list: v.ObjectSchema<{
            readonly onlineOnly: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
        }, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly storyId: v.StringSchema<undefined>;
            readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
            readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        } & {
            readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
        }, undefined>;
        readonly broadcast: v.VariantSchema<"action", [v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly storyId: v.StringSchema<undefined>;
                readonly args: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly globals: v.OptionalSchema<v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>, undefined>;
                readonly remount: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"render", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly storyId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
                readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, 120000, undefined>]>, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setArgs", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly input: v.StrictObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"setGlobals", undefined>;
        }, undefined>, v.ObjectSchema<{
            readonly runtimeIds: v.OptionalSchema<v.ArraySchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly action: v.LiteralSchema<"state", undefined>;
        }, undefined>], undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.OptionalSchema<v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.RegexAction<string, "A runtime id uses letters, digits, \".\", \"_\" and \"-\" only.">]>, undefined>;
            readonly platform: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly launchers: v.ObjectSchema<{}, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly platform: v.StringSchema<undefined>;
            readonly launcherId: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
            readonly device: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            /** Start a new runtime even when one on this platform is already online. */
            readonly fresh: v.OptionalSchema<v.BooleanSchema<undefined>, undefined>;
            readonly timeoutMs: v.OptionalSchema<v.SchemaWithPipe<readonly [v.NumberSchema<undefined>, v.IntegerAction<number, undefined>, v.MinValueAction<number, 1, undefined>, v.MaxValueAction<number, number, undefined>]>, undefined>;
        }, undefined>;
        readonly _markOffline: v.ObjectSchema<{
            readonly runtimeIds: v.ArraySchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    }, {
        readonly announce: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
        readonly leave: v.VoidSchema<undefined>;
        readonly heartbeat: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
        readonly list: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
        readonly render: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setArgs: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
        readonly setGlobals: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
        readonly state: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
        readonly broadcast: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
        readonly wait: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
        readonly launchers: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
        readonly launch: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
        readonly _markOffline: v.VoidSchema<undefined>;
    }, storybook_open_service.QueryFunctions<{
        readonly runtimes: v.VoidSchema<undefined>;
    }, {
        readonly runtimes: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    }>> & ({
        internal: true;
    } | {
        __internal_naming_error: "Operation \"_markOffline\" is prefixed with \"_\" and must set internal: true";
    });
} & {
    readonly announce: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
        }, undefined>;
    };
    readonly leave: {
        output: v.VoidSchema<undefined>;
    };
    readonly heartbeat: {
        output: v.ObjectSchema<{
            readonly known: v.BooleanSchema<undefined>;
        }, undefined>;
    };
    readonly list: {
        output: v.ArraySchema<v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>, undefined>;
    };
    readonly render: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
    };
    readonly setArgs: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly status: v.PicklistSchema<["rendered", "errored", "missing", "timeout"], undefined>;
                readonly storyId: v.StringSchema<undefined>;
                readonly durationMs: v.NumberSchema<undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>;
        }, undefined>;
    };
    readonly setGlobals: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
            }, undefined>;
        }, undefined>;
    };
    readonly state: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly result: v.ObjectSchema<{
                readonly storyId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly args: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly globals: v.RecordSchema<v.StringSchema<undefined>, v.UnknownSchema, undefined>;
                readonly phase: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly error: v.NullableSchema<v.StringSchema<undefined>, undefined>;
                readonly updatedAt: v.NumberSchema<undefined>;
            }, undefined>;
        }, undefined>;
    };
    readonly broadcast: {
        output: v.ObjectSchema<{
            readonly results: v.ArraySchema<v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                /** False when the call threw, or a render or setArgs did not end `rendered`. */
                readonly ok: v.BooleanSchema<undefined>;
                /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
                readonly result: v.OptionalSchema<v.UnknownSchema, undefined>;
                readonly error: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
            }, undefined>, undefined>;
        }, undefined>;
    };
    readonly wait: {
        output: v.ObjectSchema<{
            readonly runtimeId: v.StringSchema<undefined>;
            readonly platform: v.StringSchema<undefined>;
            readonly name: v.StringSchema<undefined>;
            readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
            readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
            readonly online: v.BooleanSchema<undefined>;
            readonly connectedAt: v.NumberSchema<undefined>;
        }, undefined>;
    };
    readonly launchers: {
        output: v.ArraySchema<v.ObjectSchema<{
            readonly id: v.StringSchema<undefined>;
            readonly platforms: v.ArraySchema<v.StringSchema<undefined>, undefined>;
            readonly description: v.StringSchema<undefined>;
        }, undefined>, undefined>;
    };
    readonly launch: {
        output: v.ObjectSchema<{
            readonly runtime: v.ObjectSchema<{
                readonly runtimeId: v.StringSchema<undefined>;
                readonly platform: v.StringSchema<undefined>;
                readonly name: v.StringSchema<undefined>;
                readonly capabilities: v.ArraySchema<v.StringSchema<undefined>, undefined>;
                /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
                readonly stories: v.NullableSchema<v.ArraySchema<v.StringSchema<undefined>, undefined>, undefined>;
                readonly online: v.BooleanSchema<undefined>;
                readonly connectedAt: v.NumberSchema<undefined>;
            }, undefined>;
            readonly launcherId: v.NullableSchema<v.StringSchema<undefined>, undefined>;
            readonly reused: v.BooleanSchema<undefined>;
            readonly detail: v.OptionalSchema<v.StringSchema<undefined>, undefined>;
        }, undefined>;
    };
    readonly _markOffline: {
        output: v.VoidSchema<undefined>;
    };
}, "headless/runtimes">;
type RuntimesServiceDef = typeof runtimesServiceDef;

export { type AnnounceInput as A, type BroadcastAction as B, type Capability as C, DEFAULT_LAUNCH_TIMEOUT_MS as D, runtimeIdSchema as E, runtimeInfoSchema as F, runtimeServiceId as G, HEARTBEAT_INTERVAL_MS as H, runtimesServiceDef as I, setArgsInputSchema as J, setGlobalsInputSchema as K, type LaunchInput as L, MAX_LAUNCH_TIMEOUT_MS as M, OFFLINE_AFTER_MS as O, type RenderInput as R, type SetArgsInput as S, type RenderResult as a, type SetGlobalsInput as b, type RuntimeState as c, type BroadcastEntry as d, type BroadcastInput as e, DEFAULT_RENDER_TIMEOUT_MS as f, type LauncherInfo as g, MAX_RENDER_TIMEOUT_MS as h, RUNTIMES_SERVICE_ID as i, RUNTIME_SERVICE_PREFIX as j, type RuntimeInfo as k, type RuntimeServiceDef as l, type RuntimesServiceDef as m, announceInputSchema as n, broadcastEntrySchema as o, broadcastInputSchema as p, capabilitySchema as q, launchInputSchema as r, launcherInfoSchema as s, makeRuntimeServiceDef as t, renderInputSchema as u, renderResultSchema as v, renderStatusSchema as w, routerRenderInputSchema as x, routerSetArgsInputSchema as y, routerSetGlobalsInputSchema as z };
