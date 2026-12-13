import {
  HEARTBEAT_INTERVAL_MS,
  makeRuntimeServiceDef,
  runtimesServiceDef
} from "./chunk-GMKVSJOA.js";
import {
  __publicField
} from "./chunk-PKBMQBKP.js";

// src/client.ts
var RuntimePausedError = class extends Error {
  constructor(runtimeId) {
    super(`Runtime "${runtimeId}" is paused: its user turned agent control off. Ask them to turn it back on, or use another runtime.`);
    __publicField(this, "agentFacing", true);
    this.name = "RuntimePausedError";
  }
};
function toPlainData(value, depth = 0, seen = /* @__PURE__ */ new WeakSet()) {
  if (typeof value === "function") return `[function ${value.name || "anonymous"}]`;
  if (typeof value === "symbol" || typeof value === "bigint") return String(value);
  if (value === null || typeof value !== "object") return value;
  if (seen.has(value) || depth > 8) return "[...]";
  seen.add(value);
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map((entry) => toPlainData(entry, depth + 1, seen));
  const out = {};
  for (const key of Object.keys(value)) {
    if (key === "_owner" || key === "$$typeof") return "[element]";
    out[key] = toPlainData(value[key], depth + 1, seen);
  }
  return out;
}
var toPlainState = (state) => ({
  ...state,
  ...state.args ? { args: toPlainData(state.args) } : {},
  ...state.globals ? { globals: toPlainData(state.globals) } : {}
});
var delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function connectRuntime(options) {
  const {
    registerService,
    runtimeId,
    platform,
    handlers,
    heartbeatMs = HEARTBEAT_INTERVAL_MS,
    announceTimeoutMs = 3e4,
    onError = (error) => console.warn("[storybook-addon-headless]", error)
  } = options;
  const capabilities = options.capabilities ?? ["render", handlers.setArgs && "args", handlers.setGlobals && "globals"].filter(Boolean);
  let paused = false;
  const guard = (run) => async (input) => {
    if (paused) throw new RuntimePausedError(runtimeId);
    return run(input);
  };
  const commands = {
    render: { handler: guard((input) => handlers.render(input)) }
  };
  if (handlers.setArgs) commands.setArgs = { handler: guard((input) => handlers.setArgs(input)) };
  if (handlers.setGlobals) commands.setGlobals = { handler: guard((input) => handlers.setGlobals(input)) };
  const runtime = registerService(makeRuntimeServiceDef(runtimeId), { commands });
  const router = registerService(runtimesServiceDef);
  const announceInput = {
    runtimeId,
    platform,
    name: options.name,
    capabilities,
    stories: options.stories ?? null
  };
  let stopped = false;
  const announce = () => router.commands.announce(announceInput).then((reply) => {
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
        await delay(Math.min(500 * 2 ** attempt, 4e3));
      }
    }
  })();
  let accepted = false;
  let pending;
  const send = (state) => {
    runtime.commands.reportState(toPlainState(state)).catch(onError);
  };
  const report = (state) => {
    if (accepted) return send(state);
    pending = { ...pending, ...state };
  };
  const accept = () => {
    if (accepted) return;
    accepted = true;
    if (pending) send(pending);
    pending = void 0;
  };
  const unobserve = options.observe?.(report);
  const timer = setInterval(() => {
    if (paused) return;
    router.commands.heartbeat({ runtimeId }).then((reply) => reply.known ? void 0 : announce()).catch(onError);
  }, heartbeatMs);
  timer.unref?.();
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
      const same = next === announceInput.stories || next && announceInput.stories && next.length === announceInput.stories.length && next.every((id, i) => id === announceInput.stories[i]);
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
      if (typeof unobserve === "function") unobserve();
      void leave();
    }
  };
}

export {
  RuntimePausedError,
  toPlainData,
  connectRuntime
};
