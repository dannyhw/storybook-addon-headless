import type { ServiceInstanceOf } from 'storybook/open-service';

import {
  OFFLINE_AFTER_MS,
  type RuntimeInfo,
  type RuntimeServiceDef,
  makeRuntimeServiceDef,
  runtimesServiceDef,
} from './definitions.ts';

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
export function registerRouter(registerService: RegisterService, { now = () => Date.now() } = {}) {
  const lastSeen = new Map<string, number>();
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
          `Runtime "${runtimeId}" (${found.platform}) is offline: it has not been heard from for ${OFFLINE_AFTER_MS / 1000}s. Relaunch or reload the app, then try again.`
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

  const checkStory = (runtime: RuntimeInfo, storyId: string | undefined) => {
    if (storyId && runtime.stories && !runtime.stories.includes(storyId)) {
      throw new HeadlessRoutingError(
        `Runtime "${runtime.runtimeId}" has no story "${storyId}" bundled. It has ${runtime.stories.length} stories, for example: ${runtime.stories.slice(0, 5).join(', ')}.`
      );
    }
  };

  router = registerService(runtimesServiceDef, {
    commands: {
      announce: {
        handler: async (input: any, ctx: any) => {
          lastSeen.set(input.runtimeId, now());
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
      heartbeat: {
        handler: async (input: any, ctx: any) => {
          const known = Boolean(ctx.self.state.runtimes[input.runtimeId]);
          if (!known) return { known: false };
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
