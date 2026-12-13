/**
 * A fake device: a separate process (its own open-service registry) that runs Storybook's real
 * PreviewWithSelection with a fake view and renderer, connects to the dev server's channel like a
 * phone would, and plugs in through connectRuntime + createPreviewHandlers.
 *
 * env: PORT + TOKEN (fixed endpoint), or TOKEN_FILE (re-read on every reconnect, as a phone fetches
 * the token from Metro), RUNTIME_ID, PLATFORM, ADD_STORY_AFTER_MS (simulates a hot reload that adds
 * a story), WEB_MODE (`standalone` or `manager`: plug in through startWebRuntime instead, as a
 * browser page would; `manager` also plays the Storybook UI: it answers the preview's hello with
 * WEB_ENABLED, turns control on or off on `headless-test/toggle`, and navigates on SELECT_STORY)
 */
import { readFileSync } from 'node:fs';

import { Channel, WebsocketTransport } from 'storybook/internal/channels';
import { PreviewWithSelection, addons, registerService } from 'storybook/preview-api';

import { connectRuntime } from '../../src/client.ts';
import { createPreviewHandlers } from '../../src/preview-adapter.ts';
import { createReconnectingTransport } from '../../src/transport.ts';
import { WEB_EVENTS, startWebRuntime } from '../../src/web.ts';

const { PORT, TOKEN, TOKEN_FILE, RUNTIME_ID = 'fake-1', PLATFORM = 'node', ADD_STORY_AFTER_MS, RENDER_AT_START, WEB_MODE, WEB_ENABLED } = process.env;

let onReconnect = () => {};
const transport = TOKEN_FILE
  ? createReconnectingTransport({
      resolve: () => {
        const { port, token } = JSON.parse(readFileSync(TOKEN_FILE, 'utf8'));
        return `ws://127.0.0.1:${port}/storybook-server-channel?token=${token}&page=preview`;
      },
      onConnect: ({ first }) => {
        console.log(`[device] ${first ? 'connected' : 'reconnected'}`);
        if (!first) onReconnect();
      },
      minDelayMs: 100,
      maxDelayMs: 500,
    })
  : new WebsocketTransport({
      url: `ws://127.0.0.1:${PORT}/storybook-server-channel?token=${TOKEN}&page=preview`,
      page: 'preview',
      onError: (e: unknown) => console.error('[device] ws error', e),
    });
// Synchronous channel: an async one needs setImmediate, which some Hermes runtimes lack.
const channel = new Channel({ transports: [transport as any] });
addons.setChannel(channel);

// --- a tiny project: one CSF file, rendered to a string -----------------------------------------
const csf = {
  default: { title: 'Button', args: { label: 'Default' } },
  Primary: { args: { label: 'Primary', primary: true } },
  Disabled: { args: { label: 'Off', disabled: true } },
  Broken: {
    render: () => {
      throw new Error('boom');
    },
  },
};
const entry = (exportName: string, name: string) => ({
  type: 'story' as const,
  subtype: 'story' as const,
  id: `button--${exportName.toLowerCase()}`,
  name,
  title: 'Button',
  importPath: './Button.stories.ts',
  exportName,
  tags: ['dev'],
});
const index = {
  v: 5,
  entries: Object.fromEntries(
    [entry('Primary', 'Primary'), entry('Disabled', 'Disabled'), entry('Broken', 'Broken')].map((e) => [e.id, e])
  ),
};

const canvas = { html: '' };
const projectAnnotations = {
  render: (args: Record<string, unknown>) => `<button${args.disabled ? ' disabled' : ''}>${String(args.label)}</button>`,
  renderToCanvas: async ({ storyFn, showMain }: any, element: typeof canvas) => {
    element.html = storyFn();
    showMain();
  },
};

const view = {
  prepareForStory: () => canvas,
  prepareForDocs: () => canvas,
  showErrorDisplay: (e: { message?: string }) => console.log('[device] showErrorDisplay', e?.message),
  showNoPreview: () => {},
  showPreparingStory: () => {},
  showPreparingDocs: () => {},
  showMain: () => {},
  showDocs: () => {},
  showStory: () => {},
  showStoryDuringRender: () => {},
};
const selectionStore = {
  selectionSpecifier: null,
  selection: undefined as any,
  setSelection(selection: any) {
    this.selection = selection;
  },
  setQueryParams() {},
};

class NodePreview extends PreviewWithSelection<any> {
  async getStoryIndexFromServer() {
    return index as any;
  }
}

const preview = new NodePreview(
  async () => csf,
  () => projectAnnotations as any,
  selectionStore as any,
  view as any
);

await preview.ready();

if (WEB_MODE) {
  // Let the test read what was drawn, and which story "the manager" navigated to.
  const selected: string[] = [];
  channel.on('headless-test/canvas?', () => channel.emit('headless-test/canvas', { runtimeId: RUNTIME_ID, html: canvas.html, selected }));
  if (WEB_MODE === 'manager') {
    // The Storybook UI's part: SELECT_STORY makes the manager select the story and tell the preview.
    channel.on('selectStory', ({ storyId }: { storyId: string }) => {
      selected.push(storyId);
      void (preview as any).onSetCurrentStory({ storyId, viewMode: 'story' });
    });
    let enabled = WEB_ENABLED === '1';
    channel.on(WEB_EVENTS.hello, () => channel.emit(WEB_EVENTS.control, { enabled }));
    channel.on('headless-test/toggle', ({ runtimeId, on }: { runtimeId: string; on: boolean }) => {
      if (runtimeId !== RUNTIME_ID) return;
      enabled = on;
      channel.emit(WEB_EVENTS.control, { enabled });
    });
    channel.on(WEB_EVENTS.status, (status: { state: string }) => console.log(`[device] status ${status.state}`));
  }
  // The test picks the id; a browser keeps a generated one in sessionStorage under these keys.
  const store = new Map<string, string>([
    ['storybook-addon-headless/runtime-id/page', RUNTIME_ID],
    ['storybook-addon-headless/runtime-id/ui', RUNTIME_ID],
  ]);
  const web = startWebRuntime({
    preview: preview as any,
    channel,
    registerService,
    embedded: WEB_MODE === 'manager',
    storage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) },
    userAgent: 'Mozilla/5.0 HeadlessChrome/140.0.0.0 Safari/537.36',
    path: '/iframe.html',
    heartbeatMs: 500,
    log: () => {},
  });
  if (web) console.log(`[device] web ${web.mode} ${web.runtimeId}`);
  console.log(`[device] ${RUNTIME_ID} ready`);
} else {

const { handlers, observe } = createPreviewHandlers({
  channel,
  // Drive the preview directly, so manager-only events never go to the server.
  actions: {
    selectStory: (storyId) => (preview as any).onSetCurrentStory({ storyId, viewMode: 'story' }),
    updateArgs: (storyId, updatedArgs) => (preview as any).onUpdateArgs({ storyId, updatedArgs }),
    updateGlobals: (globals) => (preview as any).onUpdateGlobals({ globals }),
    remount: (storyId) => (preview as any).onForceRemount({ storyId }),
  },
});

const runtime = connectRuntime({
  registerService,
  runtimeId: RUNTIME_ID,
  platform: PLATFORM,
  name: `Fake ${PLATFORM} device`,
  stories: Object.keys(index.entries),
  handlers,
  observe,
  heartbeatMs: 500,
});

// Let the test read what was drawn without a screenshot.
channel.on('headless-test/canvas?', () => channel.emit('headless-test/canvas', { runtimeId: RUNTIME_ID, html: canvas.html }));

onReconnect = () => void runtime.announceNow();

// Like an app that opens its last story at launch, while the runtime is still connecting.
if (RENDER_AT_START) void handlers.render({ storyId: RENDER_AT_START });

if (ADD_STORY_AFTER_MS) {
  setTimeout(() => {
    void runtime.updateStories([...Object.keys(index.entries), 'button--hot-added']).then(() => console.log('[device] stories updated'));
  }, Number(ADD_STORY_AFTER_MS));
}

await runtime.ready;
console.log(`[device] ${RUNTIME_ID} ready`);
}
