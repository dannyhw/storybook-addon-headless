# Writing a runtime integration

A web Storybook needs none of this: the add-on's preview entry already does it (`src/web.ts`, `startWebRuntime`, a complete example of a runtime that reuses Storybook's own channel). A runtime is any JavaScript environment that can render stories and open a WebSocket: a browser tab, a React Native app on Hermes, a custom renderer. The integration does four things:

1. Open a channel to the dev server's server channel.
2. Build handlers that drive the local preview (`createPreviewHandlers`, or your own).
3. Register the runtime with `connectRuntime`, using `registerService` bound to that channel.
4. Announce again after reconnects and after the story list changes.

Exports:

| import | what |
| ------ | ---- |
| `storybook-addon-headless/client` | `connectRuntime`, `toPlainData`, types |
| `storybook-addon-headless/preview-adapter` | `createPreviewHandlers` |
| `storybook-addon-headless/transport` | `createReconnectingTransport` |

None of them import platform code. `connectRuntime` does not import Storybook either; you pass `registerService` in.

## 1. The channel

The dev server channel is:

```
ws(s)://<host>:<storybook port>/storybook-server-channel?token=<token>&page=preview
```

The token is a random UUID made by each `storybook dev` process. It is in the instance record `~/.storybook/instances/<id>.json` (`token`, `url`, `port`), so the app needs something on the dev machine to hand it over on each connect: Metro serves it at `/storybook/open-services` in React Native, NitroUI's dev server at `/storybook-nitroui/api/server-channel`. A browser page served by Storybook itself can be given the token by the page.

The dev server accepts a client with no `Origin` header on the token alone, and a client with an `Origin` only when that origin is local. React Native on Android sends `http://10.0.2.2:…` as its Origin, so pass `headers: { origin: 'http://localhost:<port>' }` there.

Use the reconnecting transport so a dev server restart (new port, new token) is picked up without reloading the app:

```ts
import { Channel } from 'storybook/internal/channels';
import { createReconnectingTransport } from 'storybook-addon-headless/transport';

let runtime: ConnectedRuntime | undefined;

const transport = createReconnectingTransport({
  // Called before every attempt. Throw to retry later (backoff from minDelayMs to maxDelayMs).
  resolve: async () => {
    const info = await fetch(`${devHostUrl}/storybook/open-services`).then((r) => r.json());
    return { url: `ws://${host}:${info.port}/storybook-server-channel?token=${info.token}&page=preview` };
  },
  // Optional: defaults to the global WebSocket, passing headers as RN's third argument.
  // createSocket: ({ url, headers }) => new MySocket(url, headers),
  onConnect: ({ first }) => {
    // A restarted dev server has forgotten the runtime; announce now rather than on the next heartbeat.
    if (!first) runtime?.announceNow().catch(console.log);
  },
  onStatus: (status, detail) => console.log('[headless]', status, detail ?? ''),
  maxDelayMs: 10_000,
  maxBuffered: 500, // events kept while disconnected; open-service repairs gaps with a snapshot
});

// Synchronous channel: an async one needs setImmediate, which Hermes does not have.
const serverChannel = new Channel({ transports: [transport as any] });
```

The transport speaks Storybook's JSON wire format, answers the server's pings, and exposes `reconnect()` and `close()`.

## 2. Keep the preview on its own channel

Open services bind a service to whichever channel is installed globally when it registers. If you install the server channel globally, the preview's own events (renders, args, addons, an on-device UI) go to the dev server too. Install it only around registration:

```ts
import { registerService } from 'storybook/preview-api';

const registerOn = (channel: Channel): typeof registerService =>
  ((definition: any, registration?: any) => {
    const scope = globalThis as any;
    const previous = scope.__STORYBOOK_ADDONS_CHANNEL__;
    scope.__STORYBOOK_ADDONS_CHANNEL__ = channel;
    try {
      return registerService(definition, registration);
    } finally {
      scope.__STORYBOOK_ADDONS_CHANNEL__ = previous;
    }
  }) as typeof registerService;
```

(`setChannel(serverChannel)` from `storybook/preview-api` before and `setChannel(localChannel)` after does the same.) A runtime with no local preview channel, like a test fixture, can simply `addons.setChannel(serverChannel)` once.

## 3. Handlers

`createPreviewHandlers` works with any Storybook preview (`PreviewWithSelection`) that emits the standard events on a channel:

```ts
import { createPreviewHandlers } from 'storybook-addon-headless/preview-adapter';

const { handlers, observe, dispose } = createPreviewHandlers({
  channel: localPreviewChannel,           // where the preview emits STORY_RENDERED etc.
  initialStoryId: currentStoryId ?? null, // if something is already shown
  // Optional: drive the preview directly instead of emitting events on the channel.
  actions: {
    selectStory: (storyId) => preview.onSetCurrentStory({ storyId, viewMode: 'story' }),
    updateArgs: (storyId, updatedArgs) => preview.onUpdateArgs({ storyId, updatedArgs }),
    updateGlobals: (globals) => preview.onUpdateGlobals({ globals }),
    remount: (storyId) => preview.onForceRemount({ storyId }),
  },
});
```

Defaults emit `SET_CURRENT_STORY`, `UPDATE_STORY_ARGS`, `UPDATE_GLOBALS` and `FORCE_REMOUNT`. Each handler waits for the outcome: `STORY_RENDERED` → `rendered`; `STORY_ERRORED`/`STORY_THREW_EXCEPTION`/an `errored` render phase → `errored`; `STORY_MISSING` → `missing`; nothing within `timeoutMs` → `timeout`. `render` with `args` renders, then applies the args; with `globals`, applies them first.

Without a Storybook preview (a custom renderer), write the handlers yourself:

```ts
const handlers: RuntimeHandlers = {
  render: async ({ storyId, args, globals, remount, timeoutMs }) => {
    const started = Date.now();
    try {
      await myRenderer.show(storyId, { args, globals, remount });
      return { storyId, status: 'rendered', durationMs: Date.now() - started };
    } catch (error) {
      return { storyId, status: 'errored', error: String(error), durationMs: Date.now() - started };
    }
  },
  setArgs: async ({ storyId, args }) => { /* same RenderResult shape */ },
  setGlobals: async ({ globals }) => ({ globals: myRenderer.setGlobals(globals) }),
};
```

`setArgs` and `setGlobals` are optional; leave out what you can't do and leave the matching capability out.

## 4. connectRuntime

```ts
import { connectRuntime } from 'storybook-addon-headless/client';

runtime = connectRuntime({
  registerService: registerOn(serverChannel),
  runtimeId: 'ios-phone-27.0',          // stable, [A-Za-z0-9._-]{1,80}
  platform: 'ios',                      // what agents pass to launch/wait --platform
  name: 'React Native iOS 27.0',        // shown in runtime list
  capabilities: ['render', 'args', 'globals'],
  stories: storyIds,                    // bundled ids, or null if unknown; lets the server reject bad ids up front
  handlers,
  observe,                              // reports story/args/globals/phase changes to runtime state
  heartbeatMs: 5000,                    // default
  announceTimeoutMs: Number.MAX_SAFE_INTEGER, // keep retrying the first announce while no dev server answers
  onError: (error) => console.log('[headless]', error),
});

await runtime.ready;                      // the dev server accepted the announce
runtime.report({ storyId: current, phase: 'finished' }); // tell it what is already shown
```

What you get back:

| member | use |
| ------ | --- |
| `ready` | Resolves once the first announce is accepted. |
| `report(state)` | Merge `{ storyId, args, globals, phase, error }` into the runtime's state. Reports made before `ready` are held and sent after it. Values pass through `toPlainData`. |
| `announceNow()` | Announce immediately; call after every reconnect. |
| `updateStories(ids)` | Replace the bundled story list after a hot reload, and announce it. |
| `pause()` / `resume()` | Go offline at once and refuse commands (`RuntimePausedError`), then come back under the same id. For a user-facing "allow agents" switch. |
| `stop()` | Stop heartbeats and observation and tell the dev server the runtime left, so it is offline at once. |

The heartbeat also re-announces on its own when the dev server answers that it does not know the runtime, so a missed `announceNow` heals within one heartbeat.

## Hermes and other non-browser engines

Open services need, beyond a WebSocket:

- `crypto.getRandomValues` (ids via nanoid). Bare Hermes has none; polyfill it (React Native's integration falls back to `Math.random`, acceptable for a dev connection).
- `structuredClone` for snapshot replies. Hermes lacks it; Expo adds it. Polyfill with a plain-data clone.
- A synchronous `Channel` (`new Channel({ transports })` without `async: true`), since there is no `setImmediate`.

State must be plain data: `structuredClone` throws on functions. `connectRuntime` passes reports through `toPlainData`, which turns functions into `"[function name]"`, React elements into `"[element]"`, dates into ISO strings and cuts cycles; use it on anything else you put into service state.

## Testing an integration

The add-on's own tests are a template: `test/fixtures/device.ts` runs a real `PreviewWithSelection` with a fake view in a child process, and `test/fixtures/server.ts` runs a real server channel with the preset's hooks. `test/e2e-process.test.ts` covers MCP, launching from nothing, hot-reload re-announce and a dev server restart with a new token.
