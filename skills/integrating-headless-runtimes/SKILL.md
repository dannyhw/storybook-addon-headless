---
name: integrating-headless-runtimes
description: Set up storybook-addon-headless so agents can drive Storybook on devices, and connect new kinds of apps to it. Use when enabling headless or open-services control for a Storybook project, turning on `experimental_openServices` in React Native Storybook or `openServices` in NitroUI Storybook, adding a launcher so `storybook tools runtime launch` can start an app (simulator, emulator, browser), configuring or disabling the `/headless/mcp` endpoint, or writing a new runtime integration with `connectRuntime`, `createPreviewHandlers` and `createReconnectingTransport` (for a web preview, Hermes, or another framework).
---

# Integrating headless runtimes

storybook-addon-headless has two halves:

- **Server side (the add-on preset):** runs in `storybook dev`. It keeps the list of runtimes (`headless/runtimes`), routes `render`/`setArgs`/`setGlobals` to the right one, runs launchers, and serves the `runtime` toolset to the `storybook tools` CLI and to MCP at `/headless/mcp`.
- **Runtime side (`storybook-addon-headless/client`):** runs in each app. It joins the dev server's channel, registers a `headless/runtime:<runtimeId>` service whose handlers drive the app's preview, announces itself, and sends a heartbeat every 5 s.

Requirements: Storybook `^11.0.0` (open services and toolsets). The add-on is experimental and installed from GitHub: `github:dannyhw/storybook-addon-headless#<commit>`.

Pick the task:

0. **Web Storybook:** nothing to integrate. Adding the add-on makes standalone `iframe.html` pages runtimes, lets users opt Storybook UI tabs in with the "Agents" toolbar toggle, and adds a `headless-browser` launcher (see the `web` option below).

1. **Enable it in a React Native or NitroUI project:** see [references/frameworks.md](references/frameworks.md).
2. **Let agents start apps from nothing (launchers):** see [references/launchers.md](references/launchers.md).
3. **Connect a new kind of app (web preview, custom renderer, another RN framework):** see [references/runtime-adapter.md](references/runtime-adapter.md).

## Add-on options

In `.storybook/main.ts` (or `.rnstorybook/main.ts`):

```ts
addons: [
  {
    name: 'storybook-addon-headless',
    options: {
      // Shell-command launchers, see references/launchers.md
      launchers: [{ id: 'my-app-ios', platform: 'ios', command: 'sh ./scripts/launch-ios.sh {device}' }],
      // Serve MCP at /headless/mcp. Default true.
      mcp: true,
      // Web previews as runtimes; false turns this off.
      web: {
        standalone: true,  // iframe.html pages, e.g. from the headless-browser launcher (default true)
        manager: 'opt-in', // Storybook UI tabs: false | 'opt-in' (toolbar toggle or ?headless=1, default) | true
        launcher: true,    // register headless-browser, or { executable, args, headed }
      },
    },
  },
],
```

A plain string `'storybook-addon-headless'` works when you need neither option. NitroUI's `openServices` option includes the preset itself, so don't also list it in `addons` there.

## Checking the setup

1. Start `storybook dev`. The log prints `[storybook-addon-headless] MCP endpoint at http://localhost:<port>/headless/mcp`.
2. `npx storybook tools --help` lists the `runtime` tools.
3. Open the app; `npx storybook tools runtime list --attach` shows it online.
4. `npx storybook tools runtime render --attach --storyId <id>` returns `rendered`, and the app shows the story.
5. Restart `storybook dev`: the app reconnects by itself, and `runtime wait` returns it.

Driving runtimes once they are connected is covered by the `controlling-storybook-runtimes` skill.

## Design limits to know

- One service per runtime. Runtime ids must be stable (derive them from the device, not random): every id the dev server has seen keeps a registered service until it restarts.
- A runtime id is 1–80 characters of `A-Z a-z 0-9 . _ -`.
- Service state must be plain data. Story args with functions or React elements are reported as descriptions (`"[function onPress]"`, `"[element]"`).
- The dev server authenticates runtimes with its per-process token. Clients without an Origin header (native apps) need only the token; browser pages need a local Origin.
- A Storybook UI tab is driven through the manager (`SELECT_STORY`), so the user's URL, sidebar and Controls move with the agent. Pausing (`runtime.pause()`, the toolbar toggle) takes a runtime offline at once and keeps its id for `resume()`.
- No screenshots yet; the `screenshot` and `play` capabilities exist in the schema but nothing implements them.
