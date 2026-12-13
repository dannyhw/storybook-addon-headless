import {
  DEFAULT_RENDER_TIMEOUT_MS
} from "./chunk-GMKVSJOA.js";

// src/preview-adapter.ts
import {
  CURRENT_STORY_WAS_SET,
  FORCE_REMOUNT,
  GLOBALS_UPDATED,
  PLAY_FUNCTION_THREW_EXCEPTION,
  SET_CURRENT_STORY,
  STORY_ARGS_UPDATED,
  STORY_ERRORED,
  STORY_MISSING,
  STORY_PREPARED,
  STORY_RENDERED,
  STORY_RENDER_PHASE_CHANGED,
  STORY_THREW_EXCEPTION,
  UPDATE_GLOBALS,
  UPDATE_STORY_ARGS
} from "storybook/internal/core-events";
function createPreviewHandlers({ channel, actions = {}, initialStoryId = null }) {
  const act = {
    selectStory: (storyId) => channel.emit(SET_CURRENT_STORY, { storyId, viewMode: "story" }),
    updateArgs: (storyId, updatedArgs) => channel.emit(UPDATE_STORY_ARGS, { storyId, updatedArgs }),
    updateGlobals: (globals) => channel.emit(UPDATE_GLOBALS, { globals }),
    remount: (storyId) => channel.emit(FORCE_REMOUNT, { storyId }),
    ...actions
  };
  let currentStoryId = initialStoryId;
  let currentGlobals = {};
  const track = {
    [CURRENT_STORY_WAS_SET]: (payload) => {
      if (payload?.storyId) currentStoryId = payload.storyId;
    },
    [STORY_RENDERED]: (storyId) => {
      if (typeof storyId === "string") currentStoryId = storyId;
    },
    [GLOBALS_UPDATED]: (payload) => {
      if (payload?.globals) currentGlobals = payload.globals;
    }
  };
  for (const [event, listener] of Object.entries(track)) channel.on(event, listener);
  const awaitRender = (storyId, timeoutMs, trigger) => new Promise((resolve) => {
    const listeners = [];
    const done = (outcome) => {
      clearTimeout(timer);
      for (const [event, listener] of listeners) channel.off(event, listener);
      resolve(outcome);
    };
    const on = (event, listener) => {
      listeners.push([event, listener]);
      channel.on(event, listener);
    };
    on(STORY_RENDERED, (id) => {
      if (id === storyId) done({ status: "rendered", storyId });
    });
    on(STORY_MISSING, (id) => {
      if (!id || id === storyId) done({ status: "missing", storyId, error: `Story "${storyId}" is not in this runtime.` });
    });
    on(
      STORY_ERRORED,
      (e) => done({ status: "errored", storyId, error: [e?.title, e?.description].filter(Boolean).join(": ") || "Story errored" })
    );
    on(
      STORY_THREW_EXCEPTION,
      (e) => done({ status: "errored", storyId, error: e?.message ?? String(e) })
    );
    on(
      PLAY_FUNCTION_THREW_EXCEPTION,
      (e) => done({ status: "errored", storyId, error: `Play function: ${e?.message ?? String(e)}` })
    );
    const timer = setTimeout(
      () => done({ status: "timeout", storyId, error: `No render reported within ${timeoutMs} ms.` }),
      timeoutMs
    );
    trigger();
  });
  const timed = async (run) => {
    const started = Date.now();
    const outcome = await run();
    return { ...outcome, durationMs: Date.now() - started };
  };
  const handlers = {
    render: (input) => timed(async () => {
      const timeoutMs = input.timeoutMs ?? DEFAULT_RENDER_TIMEOUT_MS;
      const { storyId } = input;
      if (input.globals) act.updateGlobals(input.globals);
      let outcome;
      if (storyId !== currentStoryId) {
        outcome = await awaitRender(storyId, timeoutMs, () => act.selectStory(storyId));
      } else if (input.remount) {
        outcome = await awaitRender(storyId, timeoutMs, () => act.remount(storyId));
      } else {
        outcome = { status: "rendered", storyId };
      }
      if (outcome.status === "rendered" && input.args && Object.keys(input.args).length > 0) {
        outcome = await awaitRender(storyId, timeoutMs, () => act.updateArgs(storyId, input.args));
      }
      return outcome;
    }),
    setArgs: (input) => timed(async () => {
      const storyId = input.storyId ?? currentStoryId;
      if (!storyId) return { status: "missing", storyId: "", error: "No story is shown; render one first." };
      return awaitRender(storyId, input.timeoutMs ?? DEFAULT_RENDER_TIMEOUT_MS, () => act.updateArgs(storyId, input.args));
    }),
    setGlobals: async (input) => {
      act.updateGlobals(input.globals);
      return { globals: { ...currentGlobals, ...input.globals } };
    }
  };
  const observe = (report) => {
    const watchers = {
      [STORY_RENDER_PHASE_CHANGED]: (p) => {
        if (p?.newPhase === "loading" || p?.newPhase === "finished" || p?.newPhase === "errored" || p?.newPhase === "aborted") {
          report({ storyId: p.storyId ?? null, phase: p.newPhase, ...p.newPhase === "loading" ? { error: null } : {} });
        }
      },
      // A new story brings its own args; without this, state kept the previous story's args.
      [STORY_PREPARED]: (p) => p?.id && report({ storyId: p.id, args: p.args ?? {} }),
      [STORY_ARGS_UPDATED]: (p) => p?.args && report({ args: p.args }),
      [GLOBALS_UPDATED]: (p) => p?.globals && report({ globals: p.globals }),
      [STORY_ERRORED]: (e) => report({ error: [e?.title, e?.description].filter(Boolean).join(": ") }),
      [STORY_THREW_EXCEPTION]: (e) => report({ error: e?.message ?? String(e) })
    };
    for (const [event, listener] of Object.entries(watchers)) channel.on(event, listener);
    return () => {
      for (const [event, listener] of Object.entries(watchers)) channel.off(event, listener);
    };
  };
  const dispose = () => {
    for (const [event, listener] of Object.entries(track)) channel.off(event, listener);
  };
  return { handlers, observe, dispose };
}

export {
  createPreviewHandlers
};
