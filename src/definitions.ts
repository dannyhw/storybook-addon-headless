import * as v from 'valibot';
import { defineService } from 'storybook/open-service';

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

export const RUNTIMES_SERVICE_ID = 'headless/runtimes';
export const RUNTIME_SERVICE_PREFIX = 'headless/runtime:';
export const runtimeServiceId = (runtimeId: string) => `${RUNTIME_SERVICE_PREFIX}${runtimeId}`;

/** How long a runtime may stay silent before the router reports it offline. */
export const HEARTBEAT_INTERVAL_MS = 5_000;
export const OFFLINE_AFTER_MS = 15_000;
export const DEFAULT_RENDER_TIMEOUT_MS = 15_000;
export const MAX_RENDER_TIMEOUT_MS = 120_000;

const json = v.record(v.string(), v.unknown());

export const runtimeIdSchema = v.pipe(
  v.string(),
  v.regex(/^[A-Za-z0-9._-]{1,80}$/, 'A runtime id uses letters, digits, ".", "_" and "-" only.')
);

export const capabilitySchema = v.picklist(['render', 'args', 'globals', 'screenshot', 'play']);
export type Capability = v.InferOutput<typeof capabilitySchema>;

export const renderInputSchema = v.strictObject({
  storyId: v.string(),
  args: v.optional(json),
  globals: v.optional(json),
  remount: v.optional(v.boolean()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS))),
});
export type RenderInput = v.InferOutput<typeof renderInputSchema>;

export const renderStatusSchema = v.picklist(['rendered', 'errored', 'missing', 'timeout']);
export const renderResultSchema = v.object({
  status: renderStatusSchema,
  storyId: v.string(),
  durationMs: v.number(),
  error: v.optional(v.string()),
});
export type RenderResult = v.InferOutput<typeof renderResultSchema>;

export const setArgsInputSchema = v.strictObject({
  args: json,
  storyId: v.optional(v.string()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS))),
});
export type SetArgsInput = v.InferOutput<typeof setArgsInputSchema>;

export const setGlobalsInputSchema = v.strictObject({ globals: json });
export type SetGlobalsInput = v.InferOutput<typeof setGlobalsInputSchema>;

export type RuntimeState = {
  storyId: string | null;
  args: Record<string, unknown>;
  globals: Record<string, unknown>;
  phase: string | null;
  error: string | null;
  updatedAt: number;
};

const runtimeStateSchema = v.object({
  storyId: v.nullable(v.string()),
  args: json,
  globals: json,
  phase: v.nullable(v.string()),
  error: v.nullable(v.string()),
  updatedAt: v.number(),
});

/** The per-runtime service. Handlers are supplied at registration, by the runtime only. */
export const makeRuntimeServiceDef = (runtimeId: string) =>
  defineService({
    id: runtimeServiceId(runtimeId),
    description: `One headless Storybook runtime (${runtimeId}): what it shows, and commands that run on it.`,
    initialState: {
      storyId: null,
      args: {},
      globals: {},
      phase: null,
      error: null,
      updatedAt: 0,
    } as RuntimeState,
    queries: {
      state: {
        description: 'What the runtime currently shows.',
        input: v.void(),
        output: runtimeStateSchema,
        handler: (_input, ctx) => ({ ...ctx.self.state, args: { ...ctx.self.state.args }, globals: { ...ctx.self.state.globals } }),
      },
    },
    commands: {
      render: {
        description: 'Shows a story, optionally with args and globals, and resolves once it has rendered or failed.',
        input: renderInputSchema,
        output: renderResultSchema,
      },
      setArgs: {
        description: 'Updates args of the current story (or storyId) and resolves after the re-render.',
        input: setArgsInputSchema,
        output: renderResultSchema,
      },
      setGlobals: {
        description: 'Updates globals on the runtime.',
        input: setGlobalsInputSchema,
        output: v.object({ globals: json }),
      },
      reportState: {
        description: 'Records what the runtime shows. Called by the runtime itself.',
        input: v.object({
          storyId: v.optional(v.nullable(v.string())),
          args: v.optional(json),
          globals: v.optional(json),
          phase: v.optional(v.nullable(v.string())),
          error: v.optional(v.nullable(v.string())),
        }),
        output: v.void(),
        handler: async (input, ctx) => {
          ctx.self.setState((state) => {
            if (input.storyId !== undefined) state.storyId = input.storyId;
            if (input.args !== undefined) state.args = input.args;
            if (input.globals !== undefined) state.globals = input.globals;
            if (input.phase !== undefined) state.phase = input.phase;
            if (input.error !== undefined) state.error = input.error;
            state.updatedAt = Date.now();
          });
        },
      },
    },
  });

export type RuntimeServiceDef = ReturnType<typeof makeRuntimeServiceDef>;

export const runtimeInfoSchema = v.object({
  runtimeId: v.string(),
  platform: v.string(),
  name: v.string(),
  capabilities: v.array(v.string()),
  /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
  stories: v.nullable(v.array(v.string())),
  online: v.boolean(),
  connectedAt: v.number(),
});
export type RuntimeInfo = v.InferOutput<typeof runtimeInfoSchema>;

export const announceInputSchema = v.object({
  runtimeId: runtimeIdSchema,
  platform: v.string(),
  name: v.optional(v.string()),
  capabilities: v.array(capabilitySchema),
  stories: v.optional(v.nullable(v.array(v.string()))),
});
export type AnnounceInput = v.InferOutput<typeof announceInputSchema>;

export const MAX_LAUNCH_TIMEOUT_MS = 30 * 60_000;
export const DEFAULT_LAUNCH_TIMEOUT_MS = 10 * 60_000;

export const launcherInfoSchema = v.object({
  id: v.string(),
  platforms: v.array(v.string()),
  description: v.string(),
});
export type LauncherInfo = v.InferOutput<typeof launcherInfoSchema>;

export const launchInputSchema = v.object({
  platform: v.string(),
  launcherId: v.optional(v.string()),
  /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
  device: v.optional(v.string()),
  /** Start a new runtime even when one on this platform is already online. */
  fresh: v.optional(v.boolean()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_LAUNCH_TIMEOUT_MS))),
});
export type LaunchInput = v.InferOutput<typeof launchInputSchema>;

const targeted = <T extends v.ObjectEntries>(entries: T) =>
  v.object({ runtimeId: v.optional(runtimeIdSchema), ...entries });

export const routerRenderInputSchema = targeted(renderInputSchema.entries);
export const routerSetArgsInputSchema = targeted(setArgsInputSchema.entries);
export const routerSetGlobalsInputSchema = targeted(setGlobalsInputSchema.entries);

const routedResult = <T extends v.GenericSchema>(result: T) =>
  v.object({ runtimeId: v.string(), result });

/**
 * Which runtimes a broadcast reaches: the listed ids, or every online runtime (optionally only on
 * one platform). Listed ids that are unknown or offline get an error entry of their own.
 */
const broadcastTargets = {
  runtimeIds: v.optional(v.array(runtimeIdSchema)),
  platform: v.optional(v.string()),
};

export const broadcastInputSchema = v.variant('action', [
  v.object({ action: v.literal('render'), ...broadcastTargets, input: renderInputSchema }),
  v.object({ action: v.literal('setArgs'), ...broadcastTargets, input: setArgsInputSchema }),
  v.object({ action: v.literal('setGlobals'), ...broadcastTargets, input: setGlobalsInputSchema }),
  v.object({ action: v.literal('state'), ...broadcastTargets }),
]);
export type BroadcastInput = v.InferOutput<typeof broadcastInputSchema>;
export type BroadcastAction = BroadcastInput['action'];

export const broadcastEntrySchema = v.object({
  runtimeId: v.string(),
  /** False when the call threw, or a render or setArgs did not end `rendered`. */
  ok: v.boolean(),
  /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
  result: v.optional(v.unknown()),
  error: v.optional(v.string()),
});
export type BroadcastEntry = v.InferOutput<typeof broadcastEntrySchema>;

/** The router. Its handlers are supplied on the dev server only (see preset.ts). */
export const runtimesServiceDef = defineService({
  id: RUNTIMES_SERVICE_ID,
  description: 'Headless Storybook runtimes connected to this Storybook, and calls routed to one of them.',
  initialState: { runtimes: {} as Record<string, RuntimeInfo> },
  queries: {
    runtimes: {
      description: 'Runtimes known to this Storybook, online or not.',
      input: v.void(),
      output: v.array(runtimeInfoSchema),
      handler: (_input, ctx) =>
        Object.values(ctx.self.state.runtimes).map((r) => ({
          ...r,
          capabilities: [...r.capabilities],
          stories: r.stories ? [...r.stories] : null,
        })),
    },
  },
  commands: {
    announce: {
      description: 'A runtime says it is here and what it can do. Called by runtimes.',
      input: announceInputSchema,
      output: v.object({ runtimeId: v.string() }),
    },
    leave: {
      description: 'A runtime says it is going away (stopped, or paused by its user), so it is offline at once. Called by runtimes.',
      input: v.object({ runtimeId: runtimeIdSchema }),
      output: v.void(),
    },
    heartbeat: {
      description: 'A runtime says it is still here. Called by runtimes.',
      input: v.object({ runtimeId: runtimeIdSchema }),
      output: v.object({ known: v.boolean() }),
    },
    list: {
      description: 'Lists runtimes as the server sees them now.',
      input: v.object({ onlineOnly: v.optional(v.boolean()) }),
      output: v.array(runtimeInfoSchema),
    },
    render: {
      description: 'Renders a story on one runtime.',
      input: routerRenderInputSchema,
      output: routedResult(renderResultSchema),
    },
    setArgs: {
      description: 'Updates args on one runtime.',
      input: routerSetArgsInputSchema,
      output: routedResult(renderResultSchema),
    },
    setGlobals: {
      description: 'Updates globals on one runtime.',
      input: routerSetGlobalsInputSchema,
      output: routedResult(v.object({ globals: json })),
    },
    state: {
      description: 'What one runtime currently shows.',
      input: v.object({ runtimeId: v.optional(runtimeIdSchema) }),
      output: routedResult(runtimeStateSchema),
    },
    broadcast: {
      description:
        'Runs render, setArgs, setGlobals or state on several runtimes at once (the listed ids, or every online runtime, optionally on one platform) and returns one entry per runtime.',
      input: broadcastInputSchema,
      output: v.object({ results: v.array(broadcastEntrySchema) }),
    },
    wait: {
      description: 'Waits until a runtime (by id, or the first on a platform, or any) is online.',
      input: v.object({
        runtimeId: v.optional(runtimeIdSchema),
        platform: v.optional(v.string()),
        timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_LAUNCH_TIMEOUT_MS))),
      }),
      output: runtimeInfoSchema,
    },
    launchers: {
      description: 'Lists the launchers this Storybook can use to start runtimes.',
      input: v.object({}),
      output: v.array(launcherInfoSchema),
    },
    launch: {
      description:
        'Starts a runtime with a launcher (boot a simulator, build, install and open the app) and waits until it connects. Reuses a runtime that is already online unless `fresh` is set.',
      input: launchInputSchema,
      output: v.object({ runtime: runtimeInfoSchema, launcherId: v.nullable(v.string()), reused: v.boolean(), detail: v.optional(v.string()) }),
    },
    _markOffline: {
      internal: true,
      description: 'Marks runtimes that stopped sending heartbeats as offline. Called by the server.',
      input: v.object({ runtimeIds: v.array(v.string()) }),
      output: v.void(),
    },
  },
});

export type RuntimesServiceDef = typeof runtimesServiceDef;
