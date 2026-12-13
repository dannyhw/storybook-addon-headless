# storybook-addon-headless

> Experimental proof of concept. Not published to npm: install from GitHub
> (`github:dannyhw/storybook-addon-headless`). `dist/` is committed so git installs work
> without a build step.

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
- `runtime` toolset: `list`, `launchers`, `launch`, `wait`, `render`, `setArgs`, `setGlobals`, `state`.
  `render`, `setArgs`, `setGlobals` and `state` also broadcast: `all`, `platform` or `runtimeIds`
  send the call to several runtimes in parallel (the router's `broadcast` command), with one
  result per runtime.
  The CLI picks it up (`storybook tools runtime …`); the add-on also serves it, with core's docs
  tools, over MCP at `<storybook url>/headless/mcp` (core's `/mcp` has a fixed tool list).
- Launchers start runtimes from nothing on the dev server's machine. `runtime launch` reuses an
  online runtime on that platform, otherwise runs a launcher and waits until the runtime announces
  itself. Frameworks register launchers from their preset with `registerLauncher` from
  `storybook-addon-headless/server`; projects can declare shell-command launchers:

  ```ts
  addons: [{ name: 'storybook-addon-headless', options: { launchers: [
    { id: 'expo-ios', platform: 'ios', command: 'npx expo run:ios --device {device}' },
  ] } }]
  ```
- Reconnects: `createReconnectingTransport({ resolve })` keeps one channel for the life of the app
  and swaps the socket underneath, calling `resolve()` (fetch the current URL and token) before
  every attempt, so a restarted `storybook dev` with a new token is picked up. Call
  `runtime.announceNow()` from `onConnect` after a reconnect, and `runtime.updateStories(ids)` after
  a hot reload changes the story list.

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

## Web runtimes

With the add-on in a web Storybook, browser previews are runtimes too. No integration code is
needed: in dev every web preview is already on the dev server's channel, so the add-on's preview
entry registers it.

- **Standalone `iframe.html` pages** connect on their own. The built-in `headless-browser` launcher
  opens one in headless Chrome: `storybook tools runtime launch --platform web`. It finds Chrome,
  Chromium or Edge, or uses `CHROME_PATH`.
- **Storybook UI tabs** connect only when the user allows it: the "Agents" toolbar toggle, or
  `?headless=1` in the URL. The choice lasts for the tab's session. Stories are selected through the
  manager (`SELECT_STORY`, as addon-links does), so the URL, sidebar and Controls follow what the
  agent does. Turning the toggle off takes the tab offline at once (the router's `leave` command).
- Runtime ids are kept per tab in `sessionStorage` (`web-chrome-ui-a1b2c3`, `web-headless-chrome-…`),
  so reloads keep the same id.

```ts
{
  name: 'storybook-addon-headless',
  options: {
    web: {
      standalone: true,     // iframe.html pages (default true)
      manager: 'opt-in',    // Storybook UI tabs: false | 'opt-in' (default) | true
      launcher: true,       // the headless-browser launcher, or { executable, args, headed }
    },
    // web: false turns all of it off
  },
}
```

## Agent skills

`skills/` has two skills in the `SKILL.md` format that coding agents load:

- [`controlling-storybook-runtimes`](skills/controlling-storybook-runtimes/SKILL.md): driving connected runtimes with `storybook tools runtime …` or the `/headless/mcp` endpoint. It covers listing, launching, waiting, rendering, args, globals, state, broadcasting to several runtimes, reading results and recovering from errors.
- [`integrating-headless-runtimes`](skills/integrating-headless-runtimes/SKILL.md): setting the add-on up. It covers the React Native and NitroUI options, launchers, and writing a new runtime with `connectRuntime`, `createPreviewHandlers` and `createReconnectingTransport`.

Copy or symlink them into your agent's skills directory (for example `.claude/skills/`). They also ship in the package under `node_modules/storybook-addon-headless/skills/`.

## Tests

`pnpm test` runs two suites. `e2e-process` runs a dev-server process (real channel, the preset's
MCP endpoint and a command launcher) and device processes, and drives them only over MCP: launch
from nothing, render, hot-reload re-announce, and a server restart with a new token. `e2e` starts a real server channel with the add-on's preset, then two device processes that
run Storybook's real `PreviewWithSelection` with a fake view, and drives them through the router
and the toolset.
