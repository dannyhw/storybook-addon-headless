import {
  type AnnounceInput,
  type Capability,
  HEARTBEAT_INTERVAL_MS,
  type RenderInput,
  type RenderResult,
  type RuntimeState,
  type SetArgsInput,
  type SetGlobalsInput,
  makeRuntimeServiceDef,
  runtimesServiceDef,
} from './definitions.ts';

/**
 * The runtime side: what a phone, a browser tab or a native app calls to plug into a headless
 * Storybook. It has no platform code and no Storybook import of its own: pass in `registerService`
 * from `storybook/preview-api` (after installing a channel connected to the dev server).
 */

export type RuntimeHandlers = {
  render: (input: RenderInput) => Promise<RenderResult>;
  setArgs?: (input: SetArgsInput) => Promise<RenderResult>;
  setGlobals?: (input: SetGlobalsInput) => Promise<{ globals: Record<string, unknown> }>;
};

export type StateReport = Partial<Omit<RuntimeState, 'updatedAt'>>;

export type ConnectRuntimeOptions = {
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

export type ConnectedRuntime = {
  runtimeId: string;
  /** Resolves once the dev server has accepted the first announce. */
  ready: Promise<void>;
  report: (state: StateReport) => void;
  /** Announces again now, e.g. after the transport reconnected to a restarted dev server. */
  announceNow: () => Promise<void>;
  /** Replaces the bundled story list (after hot reload) and announces it. */
  updateStories: (stories: string[] | null) => Promise<void>;
  /**
   * Goes offline at once and refuses commands until `resume`, e.g. when the user turns agent
   * control off. The service stays registered, so resuming keeps the same runtime id.
   */
  pause: () => Promise<void>;
  /** Announces again and resumes heartbeats after `pause`. */
  resume: () => Promise<void>;
  readonly paused: boolean;
  /** Stops heartbeats and observation, and tells the dev server the runtime left. */
  stop: () => void;
};

export class RuntimePausedError extends Error {
  readonly agentFacing = true;
  constructor(runtimeId: string) {
    super(`Runtime "${runtimeId}" is paused: its user turned agent control off. Ask them to turn it back on, or use another runtime.`);
    this.name = 'RuntimePausedError';
  }
}

/**
 * Service state must be plain data: open-service snapshots it with `structuredClone`, which throws
 * on functions. Story args often hold functions (`fn()` spies, callbacks, elements), so they are
 * replaced with a description, and cycles are cut.
 */
export function toPlainData(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (typeof value === 'function') return `[function ${value.name || 'anonymous'}]`;
  if (typeof value === 'symbol' || typeof value === 'bigint') return String(value);
  if (value === null || typeof value !== 'object') return value;
  if (seen.has(value) || depth > 8) return '[...]';
  seen.add(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((entry) => toPlainData(entry, depth + 1, seen));
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value)) {
    // React elements and native handles: describe rather than walk.
    if (key === '_owner' || key === '$$typeof') return '[element]';
    out[key] = toPlainData((value as Record<string, unknown>)[key], depth + 1, seen);
  }
  return out;
}

const toPlainState = (state: StateReport): StateReport => ({
  ...state,
  ...(state.args ? { args: toPlainData(state.args) as Record<string, unknown> } : {}),
  ...(state.globals ? { globals: toPlainData(state.globals) as Record<string, unknown> } : {}),
});

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function connectRuntime(options: ConnectRuntimeOptions): ConnectedRuntime {
  const {
    registerService,
    runtimeId,
    platform,
    handlers,
    heartbeatMs = HEARTBEAT_INTERVAL_MS,
    announceTimeoutMs = 30_000,
    onError = (error) => console.warn('[storybook-addon-headless]', error),
  } = options;

  const capabilities: Capability[] =
    options.capabilities ??
    (['render', handlers.setArgs && 'args', handlers.setGlobals && 'globals'].filter(Boolean) as Capability[]);

  let paused = false;
  // A paused runtime refuses work instead of running it, so a call routed in the moment before the
  // dev server saw it leave still fails clearly.
  const guard =
    <I, O>(run: (input: I) => Promise<O>) =>
    async (input: I) => {
      if (paused) throw new RuntimePausedError(runtimeId);
      return run(input);
    };
  const commands: Record<string, { handler: (input: any) => Promise<unknown> }> = {
    render: { handler: guard((input) => handlers.render(input)) },
  };
  if (handlers.setArgs) commands.setArgs = { handler: guard((input) => handlers.setArgs!(input)) };
  if (handlers.setGlobals) commands.setGlobals = { handler: guard((input) => handlers.setGlobals!(input)) };

  // Register our own service first, with handlers, so the server can reach it as soon as it knows us.
  const runtime = registerService(makeRuntimeServiceDef(runtimeId), { commands });
  // The router without handlers: its commands go to the dev server.
  const router = registerService(runtimesServiceDef);

  const announceInput: AnnounceInput = {
    runtimeId,
    platform,
    name: options.name,
    capabilities,
    stories: options.stories ?? null,
  };

  let stopped = false;
  // Every accepted announce (the first, or one after the server forgot us) lets state reports through.
  const announce = () => router.commands.announce(announceInput).then((reply: unknown) => {
    accept();
    return reply;
  });

  const ready = (async () => {
    const deadline = Date.now() + announceTimeoutMs;
    for (let attempt = 0; ; attempt += 1) {
      try {
        await announce();
        return;
      } catch (error) {
        if (stopped || Date.now() > deadline) throw error;
        await delay(Math.min(500 * 2 ** attempt, 4_000));
      }
    }
  })();

  // State is reported only once the dev server has accepted the announce, merged into one report.
  // Its first sync reply arrives before that: when an earlier instance of this runtime (the same app,
  // relaunched) left state on the server, the fresh runtime installs it first and its reports then
  // follow that history. Reported earlier, they would start a concurrent one, which open-service
  // cannot merge: the runtime drops the server's snapshot ("concurrent snapshot reply dropped") and the
  // server refuses the runtime's entries, so agents read stale state.
  let accepted = false;
  let pending: StateReport | undefined;
  const send = (state: StateReport) => {
    runtime.commands.reportState(toPlainState(state)).catch(onError);
  };
  const report = (state: StateReport) => {
    if (accepted) return send(state);
    pending = { ...pending, ...state };
  };
  const accept = () => {
    if (accepted) return;
    accepted = true;
    if (pending) send(pending);
    pending = undefined;
  };

  const unobserve = options.observe?.(report);

  const timer = setInterval(() => {
    if (paused) return;
    router.commands
      .heartbeat({ runtimeId })
      .then((reply: { known: boolean }) => (reply.known ? undefined : announce()))
      .catch(onError);
  }, heartbeatMs);
  (timer as { unref?: () => void }).unref?.();

  ready.catch(onError);

  const leave = () => router.commands.leave({ runtimeId }).catch(onError);

  const announceNow = async () => {
    if (stopped || paused) return;
    try {
      await announce();
    } catch (error) {
      onError(error);
    }
  };

  return {
    runtimeId,
    ready,
    report,
    announceNow,
    updateStories: async (stories) => {
      const next = stories ?? null;
      const same =
        next === announceInput.stories ||
        (next && announceInput.stories && next.length === announceInput.stories.length && next.every((id, i) => id === announceInput.stories![i]));
      announceInput.stories = next;
      if (!same) await announceNow();
    },
    pause: async () => {
      if (stopped || paused) return;
      paused = true;
      await leave();
    },
    resume: async () => {
      if (stopped || !paused) return;
      paused = false;
      await announceNow();
    },
    get paused() {
      return paused;
    },
    stop: () => {
      if (stopped) return;
      stopped = true;
      clearInterval(timer);
      if (typeof unobserve === 'function') unobserve();
      void leave();
    },
  };
}
