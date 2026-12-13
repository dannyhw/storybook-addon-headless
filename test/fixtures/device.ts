/**
 * A fake device: a separate process (its own open-service registry) that runs Storybook's real
 * PreviewWithSelection with a fake view and renderer, connects to the dev server's channel like a
 * phone would, and plugs in through connectRuntime + createPreviewHandlers.
 *
 * env: PORT, TOKEN, RUNTIME_ID, PLATFORM
 */
import { Channel, WebsocketTransport } from 'storybook/internal/channels';
import { PreviewWithSelection, addons, registerService } from 'storybook/preview-api';

import { connectRuntime } from '../../src/client.ts';
import { createPreviewHandlers } from '../../src/preview-adapter.ts';

const { PORT, TOKEN, RUNTIME_ID = 'fake-1', PLATFORM = 'node' } = process.env;

const url = `ws://127.0.0.1:${PORT}/storybook-server-channel?token=${TOKEN}&page=preview`;
const transport = new WebsocketTransport({ url, page: 'preview', onError: (e: unknown) => console.error('[device] ws error', e) });
const channel = new Channel({ transports: [transport], async: true });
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

await runtime.ready;
console.log(`[device] ${RUNTIME_ID} ready`);
