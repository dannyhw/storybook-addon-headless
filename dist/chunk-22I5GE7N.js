import {
  DEFAULT_LAUNCH_TIMEOUT_MS,
  MAX_RENDER_TIMEOUT_MS,
  OFFLINE_AFTER_MS,
  RUNTIMES_SERVICE_ID,
  makeRuntimeServiceDef,
  runtimesServiceDef
} from "./chunk-GMKVSJOA.js";
import {
  describeLaunchers,
  getLaunchers
} from "./chunk-375VINYU.js";
import {
  __publicField
} from "./chunk-PKBMQBKP.js";

// src/router.ts
var HeadlessRoutingError = class extends Error {
  constructor(message) {
    super(message);
    /** Read by Storybook's MCP/CLI adapters: the message speaks to the agent and names its recovery. */
    __publicField(this, "agentFacing", true);
    this.name = "HeadlessRoutingError";
  }
};
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function registerRouter(registerService, { now = () => Date.now(), storybookUrl = () => void 0, log = () => {
} } = {}) {
  const lastSeen = /* @__PURE__ */ new Map();
  const left = /* @__PURE__ */ new Set();
  const mirrors = /* @__PURE__ */ new Map();
  let router2;
  const mirror = (runtimeId2) => {
    let m = mirrors.get(runtimeId2);
    if (!m) {
      m = registerService(makeRuntimeServiceDef(runtimeId2));
      mirrors.set(runtimeId2, m);
    }
    return m;
  };
  const list = () => router2.queries.runtimes.get();
  const pick = (runtimeId2) => {
    const online = list().filter((r) => r.online);
    if (runtimeId2) {
      const found = list().find((r) => r.runtimeId === runtimeId2);
      if (!found) {
        throw new HeadlessRoutingError(
          `No runtime "${runtimeId2}" has connected to this Storybook. Connected: ${online.map((r) => r.runtimeId).join(", ") || "none"}. Start the app with Storybook enabled, then list runtimes again.`
        );
      }
      if (!found.online) {
        throw new HeadlessRoutingError(
          left.has(runtimeId2) ? `Runtime "${runtimeId2}" (${found.platform}) is offline: it left, because its user turned agent control off or the app stopped it. Ask the user to turn it back on, or use another runtime.` : `Runtime "${runtimeId2}" (${found.platform}) is offline: it has not been heard from for ${OFFLINE_AFTER_MS / 1e3}s. Relaunch or reload the app, then try again.`
        );
      }
      return found;
    }
    if (online.length === 1) return online[0];
    throw new HeadlessRoutingError(
      online.length === 0 ? "No runtime is connected to this Storybook. Start the app with Storybook enabled, then try again." : `Several runtimes are connected (${online.map((r) => r.runtimeId).join(", ")}); pass runtimeId to choose one.`
    );
  };
  const waitFor = async (match, timeoutMs2, what) => {
    const deadline = now() + timeoutMs2;
    for (; ; ) {
      const found = list().find((r) => r.online && match(r));
      if (found) return found;
      if (now() > deadline) {
        const online = list().filter((r) => r.online).map((r) => r.runtimeId);
        throw new HeadlessRoutingError(
          `Timed out after ${Math.round(timeoutMs2 / 1e3)}s waiting for ${what}. Online now: ${online.join(", ") || "none"}. Check that the app has Storybook open-services enabled and can reach this Storybook.`
        );
      }
      await sleep(200);
    }
  };
  const checkStory = (runtime, storyId) => {
    if (storyId && runtime.stories && !runtime.stories.includes(storyId)) {
      throw new HeadlessRoutingError(
        `Runtime "${runtime.runtimeId}" has no story "${storyId}" bundled. It has ${runtime.stories.length} stories, for example: ${runtime.stories.slice(0, 5).join(", ")}.`
      );
    }
  };
  const pickMany = (runtimeIds, platform) => {
    if (runtimeIds && runtimeIds.length > 0) {
      return [...new Set(runtimeIds)].map((id) => list().find((r) => r.runtimeId === id) ?? id);
    }
    const online = list().filter((r) => r.online && (!platform || r.platform === platform));
    if (online.length === 0) {
      throw new HeadlessRoutingError(
        platform ? `No ${platform} runtime is online. Online now: ${list().filter((r) => r.online).map((r) => `${r.runtimeId} (${r.platform})`).join(", ") || "none"}. Launch one or open the app, then try again.` : "No runtime is connected to this Storybook. Start the app with Storybook enabled, then try again."
      );
    }
    return online;
  };
  const runOn = async (target, input) => {
    const runtimeId2 = typeof target === "string" ? target : target.runtimeId;
    try {
      const runtime = typeof target === "string" ? pick(target) : target.online ? target : pick(runtimeId2);
      const m = mirror(runtime.runtimeId);
      switch (input.action) {
        case "render":
        case "setArgs": {
          checkStory(runtime, input.input.storyId);
          const result = await (input.action === "render" ? m.commands.render(input.input) : m.commands.setArgs(input.input));
          return { runtimeId: runtimeId2, ok: result.status === "rendered", result };
        }
        case "setGlobals":
          return { runtimeId: runtimeId2, ok: true, result: await m.commands.setGlobals(input.input) };
        case "state":
          return { runtimeId: runtimeId2, ok: true, result: m.queries.state.get() };
      }
    } catch (error) {
      return { runtimeId: runtimeId2, ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  };
  router2 = registerService(runtimesServiceDef, {
    commands: {
      announce: {
        handler: async (input, ctx) => {
          lastSeen.set(input.runtimeId, now());
          left.delete(input.runtimeId);
          mirror(input.runtimeId);
          ctx.self.setState((state) => {
            state.runtimes[input.runtimeId] = {
              runtimeId: input.runtimeId,
              platform: input.platform,
              name: input.name ?? `${input.platform} (${input.runtimeId})`,
              capabilities: input.capabilities,
              stories: input.stories ?? null,
              online: true,
              connectedAt: now()
            };
          });
          return { runtimeId: input.runtimeId };
        }
      },
      leave: {
        handler: async (input, ctx) => {
          lastSeen.delete(input.runtimeId);
          left.add(input.runtimeId);
          if (ctx.self.state.runtimes[input.runtimeId]?.online) {
            ctx.self.setState((state) => {
              state.runtimes[input.runtimeId].online = false;
            });
          }
        }
      },
      heartbeat: {
        handler: async (input, ctx) => {
          const known = Boolean(ctx.self.state.runtimes[input.runtimeId]);
          if (!known) return { known: false };
          if (left.has(input.runtimeId)) return { known: true };
          lastSeen.set(input.runtimeId, now());
          if (!ctx.self.state.runtimes[input.runtimeId].online) {
            ctx.self.setState((state) => {
              state.runtimes[input.runtimeId].online = true;
            });
          }
          return { known: true };
        }
      },
      list: {
        handler: async (input) => list().filter((r) => !input.onlineOnly || r.online)
      },
      render: {
        handler: async ({ runtimeId: runtimeId2, ...input }) => {
          const runtime = pick(runtimeId2);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.render(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      setArgs: {
        handler: async ({ runtimeId: runtimeId2, ...input }) => {
          const runtime = pick(runtimeId2);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.setArgs(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      setGlobals: {
        handler: async ({ runtimeId: runtimeId2, ...input }) => {
          const runtime = pick(runtimeId2);
          const result = await mirror(runtime.runtimeId).commands.setGlobals(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      state: {
        handler: async ({ runtimeId: runtimeId2 }) => {
          const runtime = pick(runtimeId2);
          return { runtimeId: runtime.runtimeId, result: mirror(runtime.runtimeId).queries.state.get() };
        }
      },
      broadcast: {
        handler: async (input) => {
          const targets2 = pickMany(input.runtimeIds, input.platform);
          return { results: await Promise.all(targets2.map((target) => runOn(target, input))) };
        }
      },
      wait: {
        handler: async (input) => waitFor(
          (r) => (!input.runtimeId || r.runtimeId === input.runtimeId) && (!input.platform || r.platform === input.platform),
          input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS,
          input.runtimeId ? `runtime "${input.runtimeId}"` : input.platform ? `a ${input.platform} runtime` : "any runtime"
        )
      },
      launchers: {
        handler: async () => describeLaunchers()
      },
      launch: {
        handler: async (input) => {
          const timeoutMs2 = input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS;
          if (!input.fresh) {
            const reusable = list().find((r) => r.online && r.platform === input.platform);
            if (reusable) return { runtime: reusable, launcherId: null, reused: true };
          }
          const launchers = getLaunchers();
          const launcher = input.launcherId ? launchers.find((l) => l.id === input.launcherId) : launchers.find((l) => l.platforms.includes(input.platform));
          if (!launcher) {
            throw new HeadlessRoutingError(
              launchers.length === 0 ? `No launcher is configured, so a ${input.platform} runtime cannot be started from here. Start the app yourself and call wait, or add a launcher to the storybook-addon-headless options.` : `No launcher ${input.launcherId ? `"${input.launcherId}"` : `for platform "${input.platform}"`}. Available: ${launchers.map((l) => `${l.id} (${l.platforms.join("/")})`).join(", ")}.`
            );
          }
          const startedAt = now();
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), timeoutMs2);
          try {
            log(`launching ${input.platform} with ${launcher.id}`);
            const outcome = await launcher.launch({
              platform: input.platform,
              device: input.device,
              storybookUrl: storybookUrl(),
              signal: controller.signal,
              log: (line) => log(`[${launcher.id}] ${line}`)
            }) ?? {};
            const remaining = Math.max(1, timeoutMs2 - (now() - startedAt));
            const connected = waitFor(
              (r) => outcome.runtimeId ? r.runtimeId === outcome.runtimeId : r.platform === input.platform && r.connectedAt >= startedAt,
              remaining,
              outcome.runtimeId ? `runtime "${outcome.runtimeId}" to connect` : `a ${input.platform} runtime to connect`
            );
            const runtime = await (outcome.failure ? Promise.race([connected, outcome.failure]) : connected);
            return { runtime, launcherId: launcher.id, reused: false, ...outcome.detail ? { detail: outcome.detail } : {} };
          } finally {
            clearTimeout(timer);
          }
        }
      },
      _markOffline: {
        handler: async (input, ctx) => {
          ctx.self.setState((state) => {
            for (const id of input.runtimeIds) {
              if (state.runtimes[id]) state.runtimes[id].online = false;
            }
          });
        }
      }
    }
  });
  const sweep = () => {
    const stale = list().filter((r) => r.online && now() - (lastSeen.get(r.runtimeId) ?? 0) > OFFLINE_AFTER_MS);
    if (stale.length === 0) return Promise.resolve();
    return router2.commands._markOffline({ runtimeIds: stale.map((r) => r.runtimeId) });
  };
  return { router: router2, mirror, sweep, lastSeen };
}

// src/toolset.ts
import * as v from "valibot";
import { defineToolset } from "storybook/open-service";
var json = v.record(v.string(), v.unknown());
var runtimeId = v.optional(
  v.pipe(v.string(), v.description("Which runtime, from `runtime list`. Optional when exactly one is online."))
);
var timeoutMs = v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS)));
var router = (ctx) => ctx.getService(RUNTIMES_SERVICE_ID);
var describeRuntime = (r) => `- \`${r.runtimeId}\`: ${r.name}, ${r.platform}, ${r.online ? "online" : "offline"}; can ${r.capabilities.join(", ") || "nothing"}${r.stories ? `; ${r.stories.length} stories` : ""}`;
var describeRender = (runtime, r) => [`\`${r.storyId}\` on \`${runtime}\`: **${r.status}** in ${r.durationMs} ms.`, r.error ? `Error: ${r.error}` : ""].filter(Boolean).join("\n");
var describeGlobals = (runtime, r) => `Globals on \`${runtime}\`: \`${JSON.stringify(r.globals)}\``;
var describeState = (runtime, r) => `\`${runtime}\` shows \`${r.storyId ?? "nothing"}\` (phase ${r.phase ?? "none"}), args \`${JSON.stringify(r.args)}\`${r.error ? `, error: ${r.error}` : ""}.`;
var targets = {
  all: v.optional(v.pipe(v.boolean(), v.description("Run on every online runtime (narrow it with `platform`)."))),
  runtimeIds: v.optional(
    v.pipe(
      v.union([v.array(v.string()), v.string()]),
      v.description("Run on these runtimes, from `runtime list`: a list, or ids separated by commas.")
    )
  ),
  platform: v.optional(v.pipe(v.string(), v.description("Run on every online runtime on this platform, e.g. `ios` or `android`.")))
};
var broadcastTargets = (input) => {
  const ids = typeof input.runtimeIds === "string" ? input.runtimeIds.split(",") : input.runtimeIds;
  const runtimeIds = ids?.map((id) => String(id).trim()).filter(Boolean);
  const many = Boolean(input.all) || Boolean(runtimeIds?.length) || input.platform !== void 0;
  if (!many) return void 0;
  if (input.runtimeId) {
    throw new HeadlessRoutingError("Pass either runtimeId (one runtime) or all, runtimeIds or platform (several), not both.");
  }
  if (runtimeIds?.length && input.platform !== void 0) {
    throw new HeadlessRoutingError("Pass either runtimeIds or platform, not both: platform already picks every online runtime on it.");
  }
  return runtimeIds?.length ? { runtimeIds } : { platform: input.platform };
};
var broadcastOutcome = ({ results }, describe) => {
  const failed = results.filter((r) => !r.ok).length;
  const lines = results.map((r) => r.error ? `- \`${r.runtimeId}\`: failed. ${r.error}` : `- ${describe(r.runtimeId, r.result)}`);
  return {
    ok: failed === 0,
    data: { results },
    markdown: [`${results.length} runtime${results.length === 1 ? "" : "s"}${failed ? `, ${failed} failed` : ""}:`, ...lines].join("\n")
  };
};
var createRuntimeToolset = () => defineToolset({
  id: "runtime",
  description: "Drive headless Storybook runtimes (browser tabs, React Native apps, NitroUI apps) connected to this Storybook: list them, render stories on one, change args and globals.",
  methods: {
    list: {
      title: "List runtimes",
      description: "Lists the runtimes connected to this Storybook, with what each can do.",
      input: v.strictObject({ onlineOnly: v.optional(v.boolean()) }),
      handler: async (input, ctx) => {
        const runtimes = await router(ctx).commands.list({ onlineOnly: input.onlineOnly });
        return {
          ok: true,
          data: { runtimes },
          markdown: runtimes.length === 0 ? "No runtime is connected. Start an app with Storybook open-services enabled." : runtimes.map(describeRuntime).join("\n")
        };
      }
    },
    launchers: {
      title: "List launchers",
      description: "Lists the launchers this Storybook can use to start a runtime from nothing (boot a simulator, build and open the app).",
      input: v.strictObject({}),
      handler: async (_input, ctx) => {
        const launchers = await router(ctx).commands.launchers({});
        return {
          ok: true,
          data: { launchers },
          markdown: launchers.length === 0 ? "No launcher is configured. Start the app yourself, then use `runtime wait`." : launchers.map((l) => `- \`${l.id}\` (${l.platforms.join(", ")}): ${l.description}`).join("\n")
        };
      }
    },
    launch: {
      title: "Launch a runtime",
      description: "Starts a runtime on a platform with a launcher and waits until it is connected and ready to render. Reuses an online runtime on that platform unless `fresh` is true. Can take minutes when the app has to be built.",
      input: v.strictObject({
        platform: v.pipe(v.string(), v.description("Platform to start, e.g. `ios`, `android`, `web`.")),
        launcherId: v.optional(v.string()),
        device: v.optional(v.pipe(v.string(), v.description("Launcher-specific device: simulator UDID, emulator serial or AVD name."))),
        fresh: v.optional(v.boolean()),
        timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1)))
      }),
      handler: async (input, ctx) => {
        const { runtime, launcherId, reused, detail } = await router(ctx).commands.launch(input);
        return {
          ok: true,
          data: { runtime, launcherId, reused, detail },
          markdown: reused ? `Reused \`${runtime.runtimeId}\` (${runtime.name}), already online.` : `Launched with \`${launcherId}\`: \`${runtime.runtimeId}\` (${runtime.name}) is connected.${detail ? ` ${detail}.` : ""}`
        };
      }
    },
    wait: {
      title: "Wait for a runtime",
      description: "Waits until a runtime (by id or platform, or any) is online, e.g. after the user opened the app.",
      input: v.strictObject({ runtimeId: v.optional(v.string()), platform: v.optional(v.string()), timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))) }),
      handler: async (input, ctx) => {
        const runtime = await router(ctx).commands.wait(input);
        return { ok: true, data: { runtime }, markdown: `\`${runtime.runtimeId}\` (${runtime.name}) is online.` };
      }
    },
    render: {
      title: "Render a story on a runtime",
      description: "Shows a story on one runtime, or on several at once with `all`, `runtimeIds` or `platform`, optionally with args and globals, and waits until it has rendered. Returns the status and timing per runtime.",
      input: v.strictObject({ storyId: v.string(), runtimeId, ...targets, args: v.optional(json), globals: v.optional(json), remount: v.optional(v.boolean()), timeoutMs }),
      handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
        const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
        if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: "render", ...broadcast, input }), describeRender);
        const { runtimeId: routed, result } = await router(ctx).commands.render({ runtimeId: id, ...input });
        return { ok: result.status === "rendered", data: { runtimeId: routed, result }, markdown: describeRender(routed, result) };
      }
    },
    setArgs: {
      title: "Set args on a runtime",
      description: "Updates args of the story a runtime shows (or storyId) and waits for the re-render. Use `all`, `runtimeIds` or `platform` to update several runtimes at once.",
      input: v.strictObject({ args: json, storyId: v.optional(v.string()), runtimeId, ...targets, timeoutMs }),
      handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
        const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
        if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: "setArgs", ...broadcast, input }), describeRender);
        const { runtimeId: routed, result } = await router(ctx).commands.setArgs({ runtimeId: id, ...input });
        return { ok: result.status === "rendered", data: { runtimeId: routed, result }, markdown: describeRender(routed, result) };
      }
    },
    setGlobals: {
      title: "Set globals on a runtime",
      description: "Updates globals (theme, locale, ...) on one runtime, or on several at once with `all`, `runtimeIds` or `platform`.",
      input: v.strictObject({ globals: json, runtimeId, ...targets }),
      handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
        const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
        if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: "setGlobals", ...broadcast, input }), describeGlobals);
        const { runtimeId: routed, result } = await router(ctx).commands.setGlobals({ runtimeId: id, ...input });
        return { ok: true, data: { runtimeId: routed, ...result }, markdown: describeGlobals(routed, result) };
      }
    },
    state: {
      title: "Get runtime state",
      description: "What one runtime currently shows: story, args, globals and render phase. Use `all`, `runtimeIds` or `platform` to read several.",
      input: v.strictObject({ runtimeId, ...targets }),
      handler: async ({ runtimeId: id, all, runtimeIds, platform }, ctx) => {
        const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
        if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: "state", ...broadcast }), describeState);
        const { runtimeId: routed, result } = await router(ctx).commands.state({ runtimeId: id });
        return { ok: true, data: { runtimeId: routed, ...result }, markdown: describeState(routed, result) };
      }
    }
  }
});

export {
  registerRouter,
  createRuntimeToolset
};
