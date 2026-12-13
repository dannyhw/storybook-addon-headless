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
  UPDATE_STORY_ARGS,
} from 'storybook/internal/core-events';

import { DEFAULT_RENDER_TIMEOUT_MS, type RenderResult } from './definitions.ts';
import type { RuntimeHandlers, StateReport } from './client.ts';

/**
 * Handlers for any runtime that runs Storybook's `PreviewWithSelection` (web, React Native,
 * NitroUI). They drive the preview with the events it already understands and resolve when it
 * reports the render.
 *
 * By default the requests are emitted on `channel`. A runtime whose channel also reaches the dev
 * server can pass `actions` that call its preview directly instead (`preview.onSetCurrentStory` and
 * friends), so manager-only events do not travel to the server.
 */

type ChannelLike = {
  on: (event: string, listener: (...args: any[]) => void) => void;
  off: (event: string, listener: (...args: any[]) => void) => void;
  emit: (event: string, ...args: any[]) => void;
};

export type PreviewActions = {
  selectStory: (storyId: string) => void;
  updateArgs: (storyId: string, args: Record<string, unknown>) => void;
  updateGlobals: (globals: Record<string, unknown>) => void;
  remount: (storyId: string) => void;
};

export type PreviewHandlerOptions = {
  channel: ChannelLike;
  actions?: Partial<PreviewActions>;
  /** Story shown before the first request, if the runtime already rendered one. */
  initialStoryId?: string | null;
};

type Outcome = Omit<RenderResult, 'durationMs'>;

export function createPreviewHandlers({ channel, actions = {}, initialStoryId = null }: PreviewHandlerOptions) {
  const act: PreviewActions = {
    selectStory: (storyId) => channel.emit(SET_CURRENT_STORY, { storyId, viewMode: 'story' }),
    updateArgs: (storyId, updatedArgs) => channel.emit(UPDATE_STORY_ARGS, { storyId, updatedArgs }),
    updateGlobals: (globals) => channel.emit(UPDATE_GLOBALS, { globals }),
    remount: (storyId) => channel.emit(FORCE_REMOUNT, { storyId }),
    ...actions,
  };

  let currentStoryId: string | null = initialStoryId;
  let currentGlobals: Record<string, unknown> = {};
  const track = {
    [CURRENT_STORY_WAS_SET]: (payload: { storyId?: string }) => {
      if (payload?.storyId) currentStoryId = payload.storyId;
    },
    [STORY_RENDERED]: (storyId: string) => {
      if (typeof storyId === 'string') currentStoryId = storyId;
    },
    [GLOBALS_UPDATED]: (payload: { globals?: Record<string, unknown> }) => {
      if (payload?.globals) currentGlobals = payload.globals;
    },
  };
  for (const [event, listener] of Object.entries(track)) channel.on(event, listener as any);

  /** Starts `trigger` and resolves with the first render outcome for `storyId`. */
  const awaitRender = (storyId: string, timeoutMs: number, trigger: () => void): Promise<Outcome> =>
    new Promise((resolve) => {
      const listeners: Array<[string, (...args: any[]) => void]> = [];
      const done = (outcome: Outcome) => {
        clearTimeout(timer);
        for (const [event, listener] of listeners) channel.off(event, listener);
        resolve(outcome);
      };
      const on = (event: string, listener: (...args: any[]) => void) => {
        listeners.push([event, listener]);
        channel.on(event, listener);
      };
      on(STORY_RENDERED, (id: string) => {
        if (id === storyId) done({ status: 'rendered', storyId });
      });
      on(STORY_MISSING, (id: string) => {
        if (!id || id === storyId) done({ status: 'missing', storyId, error: `Story "${storyId}" is not in this runtime.` });
      });
      on(STORY_ERRORED, (e: { title?: string; description?: string }) =>
        done({ status: 'errored', storyId, error: [e?.title, e?.description].filter(Boolean).join(': ') || 'Story errored' })
      );
      on(STORY_THREW_EXCEPTION, (e: { message?: string }) =>
        done({ status: 'errored', storyId, error: e?.message ?? String(e) })
      );
      on(PLAY_FUNCTION_THREW_EXCEPTION, (e: { message?: string }) =>
        done({ status: 'errored', storyId, error: `Play function: ${e?.message ?? String(e)}` })
      );
      const timer = setTimeout(
        () => done({ status: 'timeout', storyId, error: `No render reported within ${timeoutMs} ms.` }),
        timeoutMs
      );
      trigger();
    });

  const timed = async (run: () => Promise<Outcome>): Promise<RenderResult> => {
    const started = Date.now();
    const outcome = await run();
    return { ...outcome, durationMs: Date.now() - started };
  };

  const handlers: Required<RuntimeHandlers> = {
    render: (input) =>
      timed(async () => {
        const timeoutMs = input.timeoutMs ?? DEFAULT_RENDER_TIMEOUT_MS;
        const { storyId } = input;
        if (input.globals) act.updateGlobals(input.globals);

        let outcome: Outcome;
        if (storyId !== currentStoryId) {
          outcome = await awaitRender(storyId, timeoutMs, () => act.selectStory(storyId));
        } else if (input.remount) {
          outcome = await awaitRender(storyId, timeoutMs, () => act.remount(storyId));
        } else {
          outcome = { status: 'rendered', storyId };
        }

        if (outcome.status === 'rendered' && input.args && Object.keys(input.args).length > 0) {
          outcome = await awaitRender(storyId, timeoutMs, () => act.updateArgs(storyId, input.args!));
        }
        return outcome;
      }),
    setArgs: (input) =>
      timed(async () => {
        const storyId = input.storyId ?? currentStoryId;
        if (!storyId) return { status: 'missing', storyId: '', error: 'No story is shown; render one first.' };
        return awaitRender(storyId, input.timeoutMs ?? DEFAULT_RENDER_TIMEOUT_MS, () => act.updateArgs(storyId, input.args));
      }),
    setGlobals: async (input) => {
      act.updateGlobals(input.globals);
      return { globals: { ...currentGlobals, ...input.globals } };
    },
  };

  /** Reports what the preview shows to the runtime service, so the server and agents can read it. */
  const observe = (report: (state: StateReport) => void) => {
    const watchers: Record<string, (...args: any[]) => void> = {
      [STORY_RENDER_PHASE_CHANGED]: (p: { newPhase?: string; storyId?: string }) => {
        if (p?.newPhase === 'loading' || p?.newPhase === 'finished' || p?.newPhase === 'errored' || p?.newPhase === 'aborted') {
          report({ storyId: p.storyId ?? null, phase: p.newPhase, ...(p.newPhase === 'loading' ? { error: null } : {}) });
        }
      },
      // A new story brings its own args; without this, state kept the previous story's args.
      [STORY_PREPARED]: (p: { id?: string; args?: Record<string, unknown> }) =>
        p?.id && report({ storyId: p.id, args: p.args ?? {} }),
      [STORY_ARGS_UPDATED]: (p: { args?: Record<string, unknown> }) => p?.args && report({ args: p.args }),
      [GLOBALS_UPDATED]: (p: { globals?: Record<string, unknown> }) => p?.globals && report({ globals: p.globals }),
      [STORY_ERRORED]: (e: { title?: string; description?: string }) =>
        report({ error: [e?.title, e?.description].filter(Boolean).join(': ') }),
      [STORY_THREW_EXCEPTION]: (e: { message?: string }) => report({ error: e?.message ?? String(e) }),
    };
    for (const [event, listener] of Object.entries(watchers)) channel.on(event, listener);
    return () => {
      for (const [event, listener] of Object.entries(watchers)) channel.off(event, listener);
    };
  };

  const dispose = () => {
    for (const [event, listener] of Object.entries(track)) channel.off(event, listener as any);
  };

  return { handlers, observe, dispose };
}
