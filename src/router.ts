import type { ServiceInstanceOf } from 'storybook/open-service';

import {
  type BroadcastEntry,
  type BroadcastInput,
  DEFAULT_LAUNCH_TIMEOUT_MS,
  OFFLINE_AFTER_MS,
  type RuntimeInfo,
  type RuntimeServiceDef,
  makeRuntimeServiceDef,
  runtimesServiceDef,
} from './definitions.ts';
import { describeLaunchers, getLaunchers } from './launchers.ts';

type RegisterService = (def: any, registration?: any) => any;
type RuntimeService = ServiceInstanceOf<RuntimeServiceDef>;

export class HeadlessRoutingError extends Error {
  /** Read by Storybook's MCP/CLI adapters: the message speaks to the agent and names its recovery. */
  readonly agentFacing = true;
  constructor(message: string) {
    super(message);
    this.name = 'HeadlessRoutingError';
  }
}

/**
 * Registers the router (`headless/runtimes`) with server-side handlers.
 *
 * `registerService` is passed in so the same code runs with the server's registry in the dev server
 * and in tests. Presence lives in memory here (`lastSeen`) and only online/offline transitions are
 * written to synced state, so heartbeats do not broadcast a patch every few seconds.
 */
export type RouterOptions = {
  now?: () => number;
  /** This Storybook's URL, passed to launchers. */
  storybookUrl?: () => string | undefined;
  log?: (line: string) => void;
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function registerRouter(
  registerService: RegisterService,
  { now = () => Date.now(), storybookUrl = () => undefined, log = () => {} }: RouterOptions = {}
) {
  const lastSeen = new Map<string, number>();
  /** Runtimes that said they left (paused by their user, or stopped), until they announce again. */
  const left = new Set<string>();
  const mirrors = new Map<string, RuntimeService>();
  let router: ServiceInstanceOf<typeof runtimesServiceDef>;

  const mirror = (runtimeId: string): RuntimeService => {
    let m = mirrors.get(runtimeId);
    if (!m) {
      // No handlers: every command on this copy is sent to the runtime that registered the same id.
      m = registerService(makeRuntimeServiceDef(runtimeId)) as RuntimeService;
      mirrors.set(runtimeId, m);
    }
    return m;
  };

  const list = (): RuntimeInfo[] => router.queries.runtimes.get();

  const pick = (runtimeId: string | undefined): RuntimeInfo => {
    const online = list().filter((r) => r.online);
    if (runtimeId) {
      const found = list().find((r) => r.runtimeId === runtimeId);
      if (!found) {
        throw new HeadlessRoutingError(
          `No runtime "${runtimeId}" has connected to this Storybook. Connected: ${online.map((r) => r.runtimeId).join(', ') || 'none'}. Start the app with Storybook enabled, then list runtimes again.`
        );
      }
      if (!found.online) {
        throw new HeadlessRoutingError(
          left.has(runtimeId)
            ? `Runtime "${runtimeId}" (${found.platform}) is offline: it left, because its user turned agent control off or the app stopped it. Ask the user to turn it back on, or use another runtime.`
            : `Runtime "${runtimeId}" (${found.platform}) is offline: it has not been heard from for ${OFFLINE_AFTER_MS / 1000}s. Relaunch or reload the app, then try again.`
        );
      }
      return found;
    }
    if (online.length === 1) return online[0];
    throw new HeadlessRoutingError(
      online.length === 0
        ? 'No runtime is connected to this Storybook. Start the app with Storybook enabled, then try again.'
        : `Several runtimes are connected (${online.map((r) => r.runtimeId).join(', ')}); pass runtimeId to choose one.`
    );
  };

  /** Polls synced router state until `match` finds an online runtime. */
  const waitFor = async (match: (r: RuntimeInfo) => boolean, timeoutMs: number, what: string): Promise<RuntimeInfo> => {
    const deadline = now() + timeoutMs;
    for (;;) {
      const found = list().find((r) => r.online && match(r));
      if (found) return found;
      if (now() > deadline) {
        const online = list().filter((r) => r.online).map((r) => r.runtimeId);
        throw new HeadlessRoutingError(
          `Timed out after ${Math.round(timeoutMs / 1000)}s waiting for ${what}. Online now: ${online.join(', ') || 'none'}. Check that the app has Storybook open-services enabled and can reach this Storybook.`
        );
      }
      await sleep(200);
    }
  };

  const checkStory = (runtime: RuntimeInfo, storyId: string | undefined) => {
    if (storyId && runtime.stories && !runtime.stories.includes(storyId)) {
      throw new HeadlessRoutingError(
        `Runtime "${runtime.runtimeId}" has no story "${storyId}" bundled. It has ${runtime.stories.length} stories, for example: ${runtime.stories.slice(0, 5).join(', ')}.`
      );
    }
  };

  /** Targets of a broadcast. Listed ids come back as given, so unknown or offline ones get an error entry. */
  const pickMany = (runtimeIds: string[] | undefined, platform: string | undefined): Array<RuntimeInfo | string> => {
    if (runtimeIds && runtimeIds.length > 0) {
      return [...new Set(runtimeIds)].map((id) => list().find((r) => r.runtimeId === id) ?? id);
    }
    const online = list().filter((r) => r.online && (!platform || r.platform === platform));
    if (online.length === 0) {
      throw new HeadlessRoutingError(
        platform
          ? `No ${platform} runtime is online. Online now: ${list().filter((r) => r.online).map((r) => `${r.runtimeId} (${r.platform})`).join(', ') || 'none'}. Launch one or open the app, then try again.`
          : 'No runtime is connected to this Storybook. Start the app with Storybook enabled, then try again.'
      );
    }
    return online;
  };

  const runOn = async (target: RuntimeInfo | string, input: BroadcastInput): Promise<BroadcastEntry> => {
    const runtimeId = typeof target === 'string' ? target : target.runtimeId;
    try {
      // pick() gives the same unknown/offline errors as a single-runtime call.
      const runtime = typeof target === 'string' ? pick(target) : target.online ? target : pick(runtimeId);
      const m = mirror(runtime.runtimeId);
      switch (input.action) {
        case 'render':
        case 'setArgs': {
          checkStory(runtime, input.input.storyId);
          const result = await (input.action === 'render' ? m.commands.render(input.input) : m.commands.setArgs(input.input));
          return { runtimeId, ok: result.status === 'rendered', result };
        }
        case 'setGlobals':
          return { runtimeId, ok: true, result: await m.commands.setGlobals(input.input) };
        case 'state':
          return { runtimeId, ok: true, result: m.queries.state.get() };
      }
    } catch (error) {
      return { runtimeId, ok: false, error: error instanceof Error ? error.message : String(error) };
    }
  };

  router = registerService(runtimesServiceDef, {
    commands: {
      announce: {
        handler: async (input: any, ctx: any) => {
          lastSeen.set(input.runtimeId, now());
          left.delete(input.runtimeId);
          mirror(input.runtimeId);
          ctx.self.setState((state: any) => {
            state.runtimes[input.runtimeId] = {
              runtimeId: input.runtimeId,
              platform: input.platform,
              name: input.name ?? `${input.platform} (${input.runtimeId})`,
              capabilities: input.capabilities,
              stories: input.stories ?? null,
              online: true,
              connectedAt: now(),
            };
          });
          return { runtimeId: input.runtimeId };
        },
      },
      leave: {
        handler: async (input: any, ctx: any) => {
          lastSeen.delete(input.runtimeId);
          left.add(input.runtimeId);
          if (ctx.self.state.runtimes[input.runtimeId]?.online) {
            ctx.self.setState((state: any) => {
              state.runtimes[input.runtimeId].online = false;
            });
          }
        },
      },
      heartbeat: {
        handler: async (input: any, ctx: any) => {
          const known = Boolean(ctx.self.state.runtimes[input.runtimeId]);
          if (!known) return { known: false };
          // A heartbeat sent just before the runtime left must not bring it back; resuming announces.
          if (left.has(input.runtimeId)) return { known: true };
          lastSeen.set(input.runtimeId, now());
          if (!ctx.self.state.runtimes[input.runtimeId].online) {
            ctx.self.setState((state: any) => {
              state.runtimes[input.runtimeId].online = true;
            });
          }
          return { known: true };
        },
      },
      list: {
        handler: async (input: any) => list().filter((r) => !input.onlineOnly || r.online),
      },
      render: {
        handler: async ({ runtimeId, ...input }: any) => {
          const runtime = pick(runtimeId);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.render(input);
          return { runtimeId: runtime.runtimeId, result };
        },
      },
      setArgs: {
        handler: async ({ runtimeId, ...input }: any) => {
          const runtime = pick(runtimeId);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.setArgs(input);
          return { runtimeId: runtime.runtimeId, result };
        },
      },
      setGlobals: {
        handler: async ({ runtimeId, ...input }: any) => {
          const runtime = pick(runtimeId);
          const result = await mirror(runtime.runtimeId).commands.setGlobals(input);
          return { runtimeId: runtime.runtimeId, result };
        },
      },
      state: {
        handler: async ({ runtimeId }: any) => {
          const runtime = pick(runtimeId);
          return { runtimeId: runtime.runtimeId, result: mirror(runtime.runtimeId).queries.state.get() };
        },
      },
      broadcast: {
        handler: async (input: BroadcastInput) => {
          const targets = pickMany(input.runtimeIds, input.platform);
          // In parallel: each runtime renders on its own device, so the slowest one sets the pace.
          return { results: await Promise.all(targets.map((target) => runOn(target, input))) };
        },
      },
      wait: {
        handler: async (input: any) =>
          waitFor(
            (r) => (!input.runtimeId || r.runtimeId === input.runtimeId) && (!input.platform || r.platform === input.platform),
            input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS,
            input.runtimeId ? `runtime "${input.runtimeId}"` : input.platform ? `a ${input.platform} runtime` : 'any runtime'
          ),
      },
      launchers: {
        handler: async () => describeLaunchers(),
      },
      launch: {
        handler: async (input: any) => {
          const timeoutMs = input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS;
          if (!input.fresh) {
            const reusable = list().find((r) => r.online && r.platform === input.platform);
            if (reusable) return { runtime: reusable, launcherId: null, reused: true };
          }
          const launchers = getLaunchers();
          const launcher = input.launcherId
            ? launchers.find((l) => l.id === input.launcherId)
            : launchers.find((l) => l.platforms.includes(input.platform));
          if (!launcher) {
            throw new HeadlessRoutingError(
              launchers.length === 0
                ? `No launcher is configured, so a ${input.platform} runtime cannot be started from here. Start the app yourself and call wait, or add a launcher to the storybook-addon-headless options.`
                : `No launcher ${input.launcherId ? `"${input.launcherId}"` : `for platform "${input.platform}"`}. Available: ${launchers.map((l) => `${l.id} (${l.platforms.join('/')})`).join(', ')}.`
            );
          }
          const startedAt = now();
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), timeoutMs);
          try {
            log(`launching ${input.platform} with ${launcher.id}`);
            const outcome =
              (await launcher.launch({
                platform: input.platform,
                device: input.device,
                storybookUrl: storybookUrl(),
                signal: controller.signal,
                log: (line) => log(`[${launcher.id}] ${line}`),
              })) ?? {};
            const remaining = Math.max(1, timeoutMs - (now() - startedAt));
            const connected = waitFor(
              (r) => (outcome.runtimeId ? r.runtimeId === outcome.runtimeId : r.platform === input.platform && r.connectedAt >= startedAt),
              remaining,
              outcome.runtimeId ? `runtime "${outcome.runtimeId}" to connect` : `a ${input.platform} runtime to connect`
            );
            const runtime = await (outcome.failure ? Promise.race([connected, outcome.failure]) : connected);
            return { runtime, launcherId: launcher.id, reused: false, ...(outcome.detail ? { detail: outcome.detail } : {}) };
          } finally {
            clearTimeout(timer);
          }
        },
      },
      _markOffline: {
        handler: async (input: any, ctx: any) => {
          ctx.self.setState((state: any) => {
            for (const id of input.runtimeIds) {
              if (state.runtimes[id]) state.runtimes[id].online = false;
            }
          });
        },
      },
    },
  }) as ServiceInstanceOf<typeof runtimesServiceDef>;

  const sweep = () => {
    const stale = list().filter((r) => r.online && now() - (lastSeen.get(r.runtimeId) ?? 0) > OFFLINE_AFTER_MS);
    if (stale.length === 0) return Promise.resolve();
    return router.commands._markOffline({ runtimeIds: stale.map((r) => r.runtimeId) });
  };

  return { router, mirror, sweep, lastSeen };
}
