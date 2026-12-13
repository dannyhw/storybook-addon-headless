// src/definitions.ts
import * as v from "valibot";
import { defineService } from "storybook/open-service";
var RUNTIMES_SERVICE_ID = "headless/runtimes";
var RUNTIME_SERVICE_PREFIX = "headless/runtime:";
var runtimeServiceId = (runtimeId) => `${RUNTIME_SERVICE_PREFIX}${runtimeId}`;
var HEARTBEAT_INTERVAL_MS = 5e3;
var OFFLINE_AFTER_MS = 15e3;
var DEFAULT_RENDER_TIMEOUT_MS = 15e3;
var MAX_RENDER_TIMEOUT_MS = 12e4;
var json = v.record(v.string(), v.unknown());
var runtimeIdSchema = v.pipe(
  v.string(),
  v.regex(/^[A-Za-z0-9._-]{1,80}$/, 'A runtime id uses letters, digits, ".", "_" and "-" only.')
);
var capabilitySchema = v.picklist(["render", "args", "globals", "screenshot", "play"]);
var renderInputSchema = v.strictObject({
  storyId: v.string(),
  args: v.optional(json),
  globals: v.optional(json),
  remount: v.optional(v.boolean()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS)))
});
var renderStatusSchema = v.picklist(["rendered", "errored", "missing", "timeout"]);
var renderResultSchema = v.object({
  status: renderStatusSchema,
  storyId: v.string(),
  durationMs: v.number(),
  error: v.optional(v.string())
});
var setArgsInputSchema = v.strictObject({
  args: json,
  storyId: v.optional(v.string()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS)))
});
var setGlobalsInputSchema = v.strictObject({ globals: json });
var runtimeStateSchema = v.object({
  storyId: v.nullable(v.string()),
  args: json,
  globals: json,
  phase: v.nullable(v.string()),
  error: v.nullable(v.string()),
  updatedAt: v.number()
});
var makeRuntimeServiceDef = (runtimeId) => defineService({
  id: runtimeServiceId(runtimeId),
  description: `One headless Storybook runtime (${runtimeId}): what it shows, and commands that run on it.`,
  initialState: {
    storyId: null,
    args: {},
    globals: {},
    phase: null,
    error: null,
    updatedAt: 0
  },
  queries: {
    state: {
      description: "What the runtime currently shows.",
      input: v.void(),
      output: runtimeStateSchema,
      handler: (_input, ctx) => ({ ...ctx.self.state, args: { ...ctx.self.state.args }, globals: { ...ctx.self.state.globals } })
    }
  },
  commands: {
    render: {
      description: "Shows a story, optionally with args and globals, and resolves once it has rendered or failed.",
      input: renderInputSchema,
      output: renderResultSchema
    },
    setArgs: {
      description: "Updates args of the current story (or storyId) and resolves after the re-render.",
      input: setArgsInputSchema,
      output: renderResultSchema
    },
    setGlobals: {
      description: "Updates globals on the runtime.",
      input: setGlobalsInputSchema,
      output: v.object({ globals: json })
    },
    reportState: {
      description: "Records what the runtime shows. Called by the runtime itself.",
      input: v.object({
        storyId: v.optional(v.nullable(v.string())),
        args: v.optional(json),
        globals: v.optional(json),
        phase: v.optional(v.nullable(v.string())),
        error: v.optional(v.nullable(v.string()))
      }),
      output: v.void(),
      handler: async (input, ctx) => {
        ctx.self.setState((state) => {
          if (input.storyId !== void 0) state.storyId = input.storyId;
          if (input.args !== void 0) state.args = input.args;
          if (input.globals !== void 0) state.globals = input.globals;
          if (input.phase !== void 0) state.phase = input.phase;
          if (input.error !== void 0) state.error = input.error;
          state.updatedAt = Date.now();
        });
      }
    }
  }
});
var runtimeInfoSchema = v.object({
  runtimeId: v.string(),
  platform: v.string(),
  name: v.string(),
  capabilities: v.array(v.string()),
  /** Story ids the runtime has bundled; null when it did not say (then any id is tried). */
  stories: v.nullable(v.array(v.string())),
  online: v.boolean(),
  connectedAt: v.number()
});
var announceInputSchema = v.object({
  runtimeId: runtimeIdSchema,
  platform: v.string(),
  name: v.optional(v.string()),
  capabilities: v.array(capabilitySchema),
  stories: v.optional(v.nullable(v.array(v.string())))
});
var MAX_LAUNCH_TIMEOUT_MS = 30 * 6e4;
var DEFAULT_LAUNCH_TIMEOUT_MS = 10 * 6e4;
var launcherInfoSchema = v.object({
  id: v.string(),
  platforms: v.array(v.string()),
  description: v.string()
});
var launchInputSchema = v.object({
  platform: v.string(),
  launcherId: v.optional(v.string()),
  /** Launcher-specific device selector (simulator UDID, emulator serial, AVD name). */
  device: v.optional(v.string()),
  /** Start a new runtime even when one on this platform is already online. */
  fresh: v.optional(v.boolean()),
  timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_LAUNCH_TIMEOUT_MS)))
});
var targeted = (entries) => v.object({ runtimeId: v.optional(runtimeIdSchema), ...entries });
var routerRenderInputSchema = targeted(renderInputSchema.entries);
var routerSetArgsInputSchema = targeted(setArgsInputSchema.entries);
var routerSetGlobalsInputSchema = targeted(setGlobalsInputSchema.entries);
var routedResult = (result) => v.object({ runtimeId: v.string(), result });
var broadcastTargets = {
  runtimeIds: v.optional(v.array(runtimeIdSchema)),
  platform: v.optional(v.string())
};
var broadcastInputSchema = v.variant("action", [
  v.object({ action: v.literal("render"), ...broadcastTargets, input: renderInputSchema }),
  v.object({ action: v.literal("setArgs"), ...broadcastTargets, input: setArgsInputSchema }),
  v.object({ action: v.literal("setGlobals"), ...broadcastTargets, input: setGlobalsInputSchema }),
  v.object({ action: v.literal("state"), ...broadcastTargets })
]);
var broadcastEntrySchema = v.object({
  runtimeId: v.string(),
  /** False when the call threw, or a render or setArgs did not end `rendered`. */
  ok: v.boolean(),
  /** What the single-runtime command returns: a RenderResult, `{ globals }`, or the runtime state. */
  result: v.optional(v.unknown()),
  error: v.optional(v.string())
});
var runtimesServiceDef = defineService({
  id: RUNTIMES_SERVICE_ID,
  description: "Headless Storybook runtimes connected to this Storybook, and calls routed to one of them.",
  initialState: { runtimes: {} },
  queries: {
    runtimes: {
      description: "Runtimes known to this Storybook, online or not.",
      input: v.void(),
      output: v.array(runtimeInfoSchema),
      handler: (_input, ctx) => Object.values(ctx.self.state.runtimes).map((r) => ({
        ...r,
        capabilities: [...r.capabilities],
        stories: r.stories ? [...r.stories] : null
      }))
    }
  },
  commands: {
    announce: {
      description: "A runtime says it is here and what it can do. Called by runtimes.",
      input: announceInputSchema,
      output: v.object({ runtimeId: v.string() })
    },
    leave: {
      description: "A runtime says it is going away (stopped, or paused by its user), so it is offline at once. Called by runtimes.",
      input: v.object({ runtimeId: runtimeIdSchema }),
      output: v.void()
    },
    heartbeat: {
      description: "A runtime says it is still here. Called by runtimes.",
      input: v.object({ runtimeId: runtimeIdSchema }),
      output: v.object({ known: v.boolean() })
    },
    list: {
      description: "Lists runtimes as the server sees them now.",
      input: v.object({ onlineOnly: v.optional(v.boolean()) }),
      output: v.array(runtimeInfoSchema)
    },
    render: {
      description: "Renders a story on one runtime.",
      input: routerRenderInputSchema,
      output: routedResult(renderResultSchema)
    },
    setArgs: {
      description: "Updates args on one runtime.",
      input: routerSetArgsInputSchema,
      output: routedResult(renderResultSchema)
    },
    setGlobals: {
      description: "Updates globals on one runtime.",
      input: routerSetGlobalsInputSchema,
      output: routedResult(v.object({ globals: json }))
    },
    state: {
      description: "What one runtime currently shows.",
      input: v.object({ runtimeId: v.optional(runtimeIdSchema) }),
      output: routedResult(runtimeStateSchema)
    },
    broadcast: {
      description: "Runs render, setArgs, setGlobals or state on several runtimes at once (the listed ids, or every online runtime, optionally on one platform) and returns one entry per runtime.",
      input: broadcastInputSchema,
      output: v.object({ results: v.array(broadcastEntrySchema) })
    },
    wait: {
      description: "Waits until a runtime (by id, or the first on a platform, or any) is online.",
      input: v.object({
        runtimeId: v.optional(runtimeIdSchema),
        platform: v.optional(v.string()),
        timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_LAUNCH_TIMEOUT_MS)))
      }),
      output: runtimeInfoSchema
    },
    launchers: {
      description: "Lists the launchers this Storybook can use to start runtimes.",
      input: v.object({}),
      output: v.array(launcherInfoSchema)
    },
    launch: {
      description: "Starts a runtime with a launcher (boot a simulator, build, install and open the app) and waits until it connects. Reuses a runtime that is already online unless `fresh` is set.",
      input: launchInputSchema,
      output: v.object({ runtime: runtimeInfoSchema, launcherId: v.nullable(v.string()), reused: v.boolean(), detail: v.optional(v.string()) })
    },
    _markOffline: {
      internal: true,
      description: "Marks runtimes that stopped sending heartbeats as offline. Called by the server.",
      input: v.object({ runtimeIds: v.array(v.string()) }),
      output: v.void()
    }
  }
});

export {
  RUNTIMES_SERVICE_ID,
  RUNTIME_SERVICE_PREFIX,
  runtimeServiceId,
  HEARTBEAT_INTERVAL_MS,
  OFFLINE_AFTER_MS,
  DEFAULT_RENDER_TIMEOUT_MS,
  MAX_RENDER_TIMEOUT_MS,
  runtimeIdSchema,
  capabilitySchema,
  renderInputSchema,
  renderStatusSchema,
  renderResultSchema,
  setArgsInputSchema,
  setGlobalsInputSchema,
  makeRuntimeServiceDef,
  runtimeInfoSchema,
  announceInputSchema,
  MAX_LAUNCH_TIMEOUT_MS,
  DEFAULT_LAUNCH_TIMEOUT_MS,
  launcherInfoSchema,
  launchInputSchema,
  routerRenderInputSchema,
  routerSetArgsInputSchema,
  routerSetGlobalsInputSchema,
  broadcastInputSchema,
  broadcastEntrySchema,
  runtimesServiceDef
};
