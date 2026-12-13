import { SELECT_STORY, STORY_INDEX_INVALIDATED } from 'storybook/internal/core-events';

import { type ConnectedRuntime, connectRuntime } from './client.ts';
import { createPreviewHandlers } from './preview-adapter.ts';

/**
 * The web runtime: a Storybook preview in a browser becomes a headless runtime. In dev, every web
 * preview is already on the dev server's channel (Storybook's browser channel joins
 * /storybook-server-channel with the page's token), so this needs no transport, token or polyfill
 * of its own; it registers the runtime on the preview's channel.
 *
 * Two modes:
 * - standalone: `iframe.html` opened on its own, typically by the headless-browser launcher. The
 *   runtime drives the preview directly.
 * - manager: the preview inside a Storybook UI tab. It only becomes a runtime when the user allows
 *   it (toolbar toggle, `?headless=1`, or `web.manager: true`), and it selects stories through the
 *   manager (`SELECT_STORY`, as addon-links does) so the URL, sidebar and panels follow.
 */

export { WEB_EVENTS } from './web-events.ts';
export type { WebRuntimeOptions, WebRuntimeStatus } from './web-events.ts';
import type { WebRuntimeOptions, WebRuntimeStatus } from './web-events.ts';
import { WEB_EVENTS } from './web-events.ts';

type ChannelLike = {
  on: (event: string, listener: (...args: any[]) => void) => void;
  off: (event: string, listener: (...args: any[]) => void) => void;
  emit: (event: string, ...args: any[]) => void;
};

/** The parts of PreviewWithSelection the runtime uses. */
export type PreviewLike = {
  ready: () => Promise<unknown>;
  currentSelection?: { storyId?: string };
  onSetCurrentStory: (selection: { storyId: string; viewMode?: string }) => unknown;
  onUpdateArgs: (input: { storyId: string; updatedArgs: Record<string, unknown> }) => unknown;
  onUpdateGlobals: (input: { globals: Record<string, unknown> }) => unknown;
  onForceRemount: (input: { storyId: string }) => unknown;
  storyStoreValue?: { storyIndex?: { entries?: Record<string, { type?: string }> } };
};

export type WebRuntimeDeps = {
  preview: PreviewLike;
  channel: ChannelLike;
  registerService: (definition: any, registration?: any) => any;
  /** Inside a Storybook UI (the page has a parent frame). */
  embedded: boolean;
  /** Per-tab storage for a stable runtime id (sessionStorage in a browser). */
  storage?: { getItem: (key: string) => string | null; setItem: (key: string, value: string) => void };
  userAgent?: string;
  /** Page path, for the runtime's name. */
  path?: string;
  options?: WebRuntimeOptions;
  heartbeatMs?: number;
  log?: (...args: unknown[]) => void;
};

const ID_KEY = 'storybook-addon-headless/runtime-id';

/** `headless-chrome`, `chrome`, `firefox`, `safari`, `edge` or `browser`, from a user agent. */
export function browserName(userAgent = ''): string {
  if (/HeadlessChrome/.test(userAgent)) return 'headless-chrome';
  if (/Edg\//.test(userAgent)) return 'edge';
  if (/Firefox\//.test(userAgent)) return 'firefox';
  if (/Chrome\//.test(userAgent)) return 'chrome';
  if (/Safari\//.test(userAgent)) return 'safari';
  return 'browser';
}

const label: Record<string, string> = {
  'headless-chrome': 'Headless Chrome',
  chrome: 'Chrome',
  edge: 'Edge',
  firefox: 'Firefox',
  safari: 'Safari',
  browser: 'Browser',
};

/**
 * A runtime id that stays the same across reloads of one tab and differs between tabs, so the dev
 * server (which never unregisters a runtime's service) does not collect one per page load.
 */
export function webRuntimeId(deps: Pick<WebRuntimeDeps, 'storage' | 'userAgent' | 'embedded'>, random = Math.random): string {
  const kind = deps.embedded ? 'ui' : 'page';
  const key = `${ID_KEY}/${kind}`;
  const stored = deps.storage?.getItem(key);
  if (stored && /^[A-Za-z0-9._-]{1,80}$/.test(stored)) return stored;
  const suffix = random().toString(36).slice(2, 8).padEnd(6, '0');
  const id = `web-${browserName(deps.userAgent)}${deps.embedded ? '-ui' : ''}-${suffix}`;
  deps.storage?.setItem(key, id);
  return id;
}

const storyIds = (preview: PreviewLike): string[] | null => {
  const entries = preview.storyStoreValue?.storyIndex?.entries;
  if (!entries) return null;
  return Object.entries(entries)
    .filter(([, entry]) => entry?.type === 'story')
    .map(([id]) => id)
    .sort();
};

export type WebRuntime = {
  runtimeId: string;
  /** standalone or manager, or null when this page does not become a runtime. */
  mode: 'standalone' | 'manager';
  setEnabled: (enabled: boolean) => Promise<void>;
  readonly runtime: ConnectedRuntime | undefined;
  dispose: () => void;
};

/**
 * Starts the web runtime for this page, or returns undefined when the options leave it out. In
 * manager mode it waits for the manager to turn it on.
 */
export function startWebRuntime(deps: WebRuntimeDeps): WebRuntime | undefined {
  const { preview, channel, embedded, options = {}, log = (...args) => console.log('[storybook-addon-headless]', ...args) } = deps;
  const mode = embedded ? 'manager' : 'standalone';
  if (mode === 'standalone' && options.standalone === false) return undefined;
  if (mode === 'manager' && (options.manager ?? 'opt-in') === false) return undefined;

  const runtimeId = webRuntimeId(deps);
  const browser = browserName(deps.userAgent);
  let runtime: ConnectedRuntime | undefined;
  let disposed = false;
  const cleanups: Array<() => void> = [];

  const status = (state: WebRuntimeStatus['state'], error?: string) => {
    if (mode === 'manager') channel.emit(WEB_EVENTS.status, { runtimeId, state, ...(error ? { error } : {}) } satisfies WebRuntimeStatus);
  };

  const connect = async () => {
    await preview.ready();
    const { handlers, observe, dispose } = createPreviewHandlers({
      channel,
      initialStoryId: preview.currentSelection?.storyId ?? null,
      actions: {
        // In a Storybook UI the manager owns the selection: ask it to navigate, as addon-links does,
        // and it tells the preview to render. On its own page, drive the preview directly.
        selectStory: (storyId) =>
          mode === 'manager'
            ? channel.emit(SELECT_STORY, { storyId, viewMode: 'story' })
            : void preview.onSetCurrentStory({ storyId, viewMode: 'story' }),
        updateArgs: (storyId, updatedArgs) => void preview.onUpdateArgs({ storyId, updatedArgs }),
        updateGlobals: (globals) => void preview.onUpdateGlobals({ globals }),
        remount: (storyId) => void preview.onForceRemount({ storyId }),
      },
    });
    cleanups.push(dispose);

    const connected = connectRuntime({
      registerService: deps.registerService,
      runtimeId,
      platform: 'web',
      name: mode === 'manager' ? `Storybook UI (${label[browser]})` : `${label[browser]} (${deps.path ?? 'iframe.html'})`,
      stories: storyIds(preview),
      handlers,
      observe,
      heartbeatMs: deps.heartbeatMs,
      announceTimeoutMs: Number.MAX_SAFE_INTEGER,
      onError: (error) => log(error),
    });

    // After a story file changes the preview reloads its index; tell the dev server the new ids.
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

  let connecting: Promise<ConnectedRuntime> | undefined;
  const setEnabled = async (enabled: boolean) => {
    if (disposed) return;
    try {
      if (enabled) {
        if (!connecting) {
          status('connecting');
          connecting = connect();
          runtime = await connecting;
          log(`registered as runtime "${runtimeId}"`);
        } else {
          runtime = await connecting;
          await runtime.resume();
        }
        status('online');
      } else if (connecting) {
        runtime = await connecting;
        await runtime.pause();
        status('paused');
      } else {
        status('paused');
      }
    } catch (error) {
      status('error', error instanceof Error ? error.message : String(error));
      log(error);
    }
  };

  if (mode === 'standalone') {
    void setEnabled(true);
  } else {
    // The manager decides; ask it now (it may have answered before this preview loaded).
    const onControl = (input: { enabled?: boolean }) => void setEnabled(Boolean(input?.enabled));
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
    },
  };
}
