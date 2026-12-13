import {
  connectRuntime
} from "./chunk-BJCDWV6V.js";
import {
  WEB_EVENTS
} from "./chunk-VLKVCORO.js";
import {
  createPreviewHandlers
} from "./chunk-W5QDDXLE.js";

// src/web.ts
import { SELECT_STORY, STORY_INDEX_INVALIDATED } from "storybook/internal/core-events";
var ID_KEY = "storybook-addon-headless/runtime-id";
function browserName(userAgent = "") {
  if (/HeadlessChrome/.test(userAgent)) return "headless-chrome";
  if (/Edg\//.test(userAgent)) return "edge";
  if (/Firefox\//.test(userAgent)) return "firefox";
  if (/Chrome\//.test(userAgent)) return "chrome";
  if (/Safari\//.test(userAgent)) return "safari";
  return "browser";
}
var label = {
  "headless-chrome": "Headless Chrome",
  chrome: "Chrome",
  edge: "Edge",
  firefox: "Firefox",
  safari: "Safari",
  browser: "Browser"
};
function webRuntimeId(deps, random = Math.random) {
  const kind = deps.embedded ? "ui" : "page";
  const key = `${ID_KEY}/${kind}`;
  const stored = deps.storage?.getItem(key);
  if (stored && /^[A-Za-z0-9._-]{1,80}$/.test(stored)) return stored;
  const suffix = random().toString(36).slice(2, 8).padEnd(6, "0");
  const id = `web-${browserName(deps.userAgent)}${deps.embedded ? "-ui" : ""}-${suffix}`;
  deps.storage?.setItem(key, id);
  return id;
}
var storyIds = (preview) => {
  const entries = preview.storyStoreValue?.storyIndex?.entries;
  if (!entries) return null;
  return Object.entries(entries).filter(([, entry]) => entry?.type === "story").map(([id]) => id).sort();
};
function startWebRuntime(deps) {
  const { preview, channel, embedded, options = {}, log = (...args) => console.log("[storybook-addon-headless]", ...args) } = deps;
  const mode = embedded ? "manager" : "standalone";
  if (mode === "standalone" && options.standalone === false) return void 0;
  if (mode === "manager" && (options.manager ?? "opt-in") === false) return void 0;
  const runtimeId = webRuntimeId(deps);
  const browser = browserName(deps.userAgent);
  let runtime;
  let disposed = false;
  const cleanups = [];
  const status = (state, error) => {
    if (mode === "manager") channel.emit(WEB_EVENTS.status, { runtimeId, state, ...error ? { error } : {} });
  };
  const connect = async () => {
    await preview.ready();
    const { handlers, observe, dispose } = createPreviewHandlers({
      channel,
      initialStoryId: preview.currentSelection?.storyId ?? null,
      actions: {
        // In a Storybook UI the manager owns the selection: ask it to navigate, as addon-links does,
        // and it tells the preview to render. On its own page, drive the preview directly.
        selectStory: (storyId) => mode === "manager" ? channel.emit(SELECT_STORY, { storyId, viewMode: "story" }) : void preview.onSetCurrentStory({ storyId, viewMode: "story" }),
        updateArgs: (storyId, updatedArgs) => void preview.onUpdateArgs({ storyId, updatedArgs }),
        updateGlobals: (globals) => void preview.onUpdateGlobals({ globals }),
        remount: (storyId) => void preview.onForceRemount({ storyId })
      }
    });
    cleanups.push(dispose);
    const connected = connectRuntime({
      registerService: deps.registerService,
      runtimeId,
      platform: "web",
      name: mode === "manager" ? `Storybook UI (${label[browser]})` : `${label[browser]} (${deps.path ?? "iframe.html"})`,
      stories: storyIds(preview),
      handlers,
      observe,
      heartbeatMs: deps.heartbeatMs,
      announceTimeoutMs: Number.MAX_SAFE_INTEGER,
      onError: (error) => log(error)
    });
    const onIndexInvalidated = () => {
      setTimeout(() => void connected.updateStories(storyIds(preview)), 500);
    };
    channel.on(STORY_INDEX_INVALIDATED, onIndexInvalidated);
    cleanups.push(() => channel.off(STORY_INDEX_INVALIDATED, onIndexInvalidated));
    await connected.ready;
    const current = preview.currentSelection?.storyId;
    if (current) connected.report({ storyId: current });
    return connected;
  };
  let connecting;
  const setEnabled = async (enabled) => {
    if (disposed) return;
    try {
      if (enabled) {
        if (!connecting) {
          status("connecting");
          connecting = connect();
          runtime = await connecting;
          log(`registered as runtime "${runtimeId}"`);
        } else {
          runtime = await connecting;
          await runtime.resume();
        }
        status("online");
      } else if (connecting) {
        runtime = await connecting;
        await runtime.pause();
        status("paused");
      } else {
        status("paused");
      }
    } catch (error) {
      status("error", error instanceof Error ? error.message : String(error));
      log(error);
    }
  };
  if (mode === "standalone") {
    void setEnabled(true);
  } else {
    const onControl = (input) => void setEnabled(Boolean(input?.enabled));
    channel.on(WEB_EVENTS.control, onControl);
    cleanups.push(() => channel.off(WEB_EVENTS.control, onControl));
    channel.emit(WEB_EVENTS.hello, { runtimeId });
  }
  return {
    runtimeId,
    mode,
    setEnabled,
    get runtime() {
      return runtime;
    },
    dispose: () => {
      disposed = true;
      runtime?.stop();
      for (const cleanup of cleanups) cleanup();
    }
  };
}

export {
  browserName,
  webRuntimeId,
  startWebRuntime
};
