# storybook-addon-headless

Proof of concept: a headless Storybook. Runtimes (browser tabs, React Native apps, NitroUI apps)
plug into a running `storybook dev` as open-service peers. Agents then list them and render
stories on one of them through the `runtime` toolset (`storybook tools runtime …`).

## How it fits together

- `headless/runtime:<runtimeId>`: one service per runtime. The runtime registers it with real
  handlers (`render`, `setArgs`, `setGlobals`). The dev server registers the same id with no
  handlers, so calling it there runs it on that runtime only.
- `headless/runtimes`: the router, implemented on the dev server. It keeps the list of runtimes
  (announce + heartbeat, offline after 15 s of silence) and forwards calls to one of them.
  Clients such as the attached CLI can only reach the server, so they go through the router.
- `runtime` toolset: `list`, `render`, `setArgs`, `setGlobals`, `state`.

## Use

Storybook config (dev server):

```ts
// .storybook/main.ts
export default { addons: ['storybook-addon-headless'] };
```

Runtime (any JS environment with a channel connected to the dev server):

```ts
import { registerService } from 'storybook/preview-api';
import { connectRuntime } from 'storybook-addon-headless/client';
import { createPreviewHandlers } from 'storybook-addon-headless/preview-adapter';

const { handlers, observe } = createPreviewHandlers({ channel, actions: { /* optional direct preview calls */ } });
connectRuntime({ registerService, runtimeId: 'android-1', platform: 'android', stories, handlers, observe });
```

The channel must reach `ws://<host>:<port>/storybook-server-channel?token=<token>&page=preview`.
In Hermes and other bare engines, polyfill `crypto.getRandomValues` and `structuredClone` first,
and create the channel without `async: true` (an async channel needs `setImmediate`, which NitroUI's
Hermes runtime lacks).

Keep the runtime's own preview events off the server: open a separate channel to the dev server and
install it with `setChannel` only around `connectRuntime` (services bind to the channel installed
when they register), then restore the runtime's own channel. Both the React Native and NitroUI
integrations do this.

## Tests

`pnpm test` starts a real server channel with the add-on's preset, then two device processes that
run Storybook's real `PreviewWithSelection` with a fake view, and drives them through the router
and the toolset.
