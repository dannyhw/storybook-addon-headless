---
name: controlling-storybook-runtimes
description: Drive Storybook runtimes (React Native apps, NitroUI apps, browser tabs) connected to a running `storybook dev` through storybook-addon-headless, from the `storybook tools runtime` CLI or the `/headless/mcp` MCP endpoint. Use when asked to render a story on a device, simulator or emulator, or on several devices at once (all, every iOS/Android device, a list of devices), change a story's args or globals (theme, locale) on a device, check what a device shows, list connected runtimes, launch an app from nothing so it can render stories, or wait for an app to connect. Also use when a `runtime` command fails with "No runtime", "offline", "Several runtimes", "has no story" or "No launcher".
---

# Controlling Storybook runtimes

storybook-addon-headless turns `storybook dev` into a server that apps subscribe to. Each app that joins is a **runtime**: one phone, simulator, emulator or browser tab, with an id like `ios-phone-27.0` or `android-emulator-5558`. You never talk to a device directly; you ask the dev server, and it forwards the request to the runtime you name.

Runtimes are apps on devices and browsers on the web:

- **Web (`platform: web`):** `web-headless-chrome-…` runtimes are standalone `iframe.html` pages, usually opened by the `headless-browser` launcher (`runtime launch --platform web`). `web-<browser>-ui-…` runtimes are Storybook UI tabs whose user turned on the "Agents" toolbar toggle; rendering there moves the user's sidebar, URL and Controls too, so the user sees what you do.
- **Devices:** React Native and NitroUI apps on simulators, emulators and phones.

Everything is exposed twice, with the same names and arguments:

- **CLI:** `npx storybook tools runtime <tool> [--flag value ...]`, see [references/cli.md](references/cli.md).
- **MCP:** `POST <storybook url>/headless/mcp`, tools `runtime-list`, `runtime-render`, ..., see [references/mcp.md](references/mcp.md).

Use whichever your environment has. Use the project's package manager runner (`npx`, `pnpm exec`, `yarn`, `bunx`).

## Before anything: `storybook dev` must be running

The `runtime` tools only work against a running dev server: runtimes connect to it, and the CLI forwards to it. The CLI's help marks them `[local]`, but without a dev server there is nothing to route to and `list` will say no runtime is connected.

- Pass `--attach` so the CLI fails loudly instead of falling back to local mode, or `-p <port>` to target a dev server on a known port. `-p` goes before the toolset name: `npx storybook tools -p 6006 runtime list`.
- If no dev server is running, start it (`npm run storybook`, or whatever script runs `storybook dev`) in the background, and wait for it to print its URL.

## The loop

1. **See what is connected:** `runtime list` (add `--onlineOnly true` to hide offline ones). Each entry has its id, platform, capabilities (`render`, `args`, `globals`, ...) and how many stories it has bundled.
2. **Get a runtime if none is online:**
   - `runtime launchers` shows how this project can start apps.
   - `runtime launch --platform ios` (or `android`, `web`) starts one and returns once it is connected and ready. It reuses an online runtime on that platform unless you pass `--fresh true`. Building an app can take minutes.
   - No launcher? Ask the user to open the app, then `runtime wait --platform android` (or `--runtimeId <id>`).
3. **Render:** `runtime render --storyId example-button--primary`. Find story ids with `docs list` or from `runtime list` output. Pass `--args '{"label":"Hi"}'` and `--globals '{"theme":"dark"}'` to apply them as part of the render.
4. **Tweak:** `runtime set-args --args '{"disabled":true}'` re-renders the current story with new args. `runtime set-globals --globals '{"locale":"fr"}'` changes globals.
5. **Check:** `runtime state` says which story the runtime shows, its args and globals, the render phase and any error.
6. **Look at it:** the add-on does not take screenshots. Use the platform's own tools (simulator/emulator screenshot, a device MCP, a browser) to see the result after `render` returns `rendered`.

`--runtimeId` is optional on every tool when exactly one runtime is online. When several are online, pass it, or target several at once (below).

## Several runtimes at once (broadcast)

`render`, `set-args`, `set-globals` and `state` can run on several runtimes in parallel, instead of `--runtimeId`:

- `--all`: every online runtime.
- `--platform android`: every online runtime on that platform.
- `--runtimeIds ios-phone-27.0,android-emulator-5558`: these runtimes (comma-separated, or a JSON array).

```sh
npx storybook tools runtime render --attach --all --storyId example-button--primary --globals '{"theme":"dark"}'
npx storybook tools runtime state --attach --platform ios
```

You get one entry per runtime: `{ runtimeId, ok, result?, error? }`. The call is `ok` only if every runtime succeeded. One device failing (errored story, offline, unknown id, story not bundled) doesn't stop the others; read each entry. Use broadcast to check a story on iOS and Android together, then screenshot each device.

Combining `--runtimeId` with the broadcast flags, or `--runtimeIds` with `--platform`, is rejected.

## Reading results

`render` and `set-args` return a status:

| status     | meaning | what to do |
| ---------- | ------- | ---------- |
| `rendered` | The story finished rendering. | Done. Screenshot if needed. |
| `errored`  | The story threw while rendering or in its play function; `error` holds the message. | Read the error; fix the story or the args. |
| `missing`  | The runtime does not know that story id. | Check the id with `docs list`; the app may need a reload to pick up new stories. |
| `timeout`  | No render outcome within `timeoutMs` (default 15000, max 120000). | Check `runtime state`; retry with a larger `--timeoutMs`, or the app may be stuck. |

The CLI prints markdown by default; add `--json` for the structured result (`{ runtimeId, result: { storyId, status, durationMs, error? } }`).

## Errors and recovery

The dev server's errors say what to do next. The common ones:

- **"No runtime is connected to this Storybook"**: launch one (`runtime launch --platform …`) or ask the user to open the app, then `runtime wait`.
- **"Runtime "x" … is offline: it left, because its user turned agent control off"** (or "is paused"): the user switched the "Agents" toggle off in that Storybook tab. Don't work around it; ask them, or use another runtime (`runtime launch --platform web` opens a headless one).
- **"Runtime "x" is offline"**: it has not sent a heartbeat for 15 s. The app was closed, backgrounded, or lost the network. Relaunch it (`runtime launch --platform … --fresh true`) or ask the user to reopen it.
- **"Several runtimes are connected (a, b); pass runtimeId"**: pass `--runtimeId`.
- **"Runtime "x" has no story "y" bundled"**: the id is wrong or the app was built before the story existed. The error lists example ids. With Fast Refresh the app re-announces its stories after a hot reload, so `runtime list` again.
- **"No launcher is configured"**: this project cannot start apps for you. Ask the user to open the app, or add a launcher (see the `integrating-headless-runtimes` skill).
- **"Timed out … waiting for …"**: the app never connected. See [references/troubleshooting.md](references/troubleshooting.md).

Restarting `storybook dev` is safe: runtimes reconnect and announce themselves again within a few seconds (NitroUI apps reload their JS on a dev server restart). Run `runtime wait` after a restart before rendering.

## Do and don't

- Do run `runtime list` first in a new session, and again after a restart or when a runtime id fails.
- Do pass `--runtimeId` whenever more than one runtime could be online, or broadcast on purpose with `--all`, `--platform` or `--runtimeIds`.
- Do treat `ok: false` (or a non-`rendered` status) as a failure to report, not a success.
- Don't guess story ids; get them from `docs list` or the error message.
- Don't pass functions or JSX in `--args`; args travel as JSON.
- Don't kill or restart the user's simulator, emulator or dev server unless they asked; prefer `launch` (which reuses what is running) and `wait`.
