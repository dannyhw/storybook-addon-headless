# Troubleshooting runtimes

## `runtime list` is empty

1. Is `storybook dev` running, and is the CLI attached to it? Rerun with `--attach` (or `-p <port>`). Without a dev server the CLI runs locally and sees no runtimes.
2. Is the add-on enabled? `runtime` must appear in `npx storybook tools --help`. React Native enables it through `withStorybook(config, { experimental_openServices: true })` in `metro.config.js` plus the add-on in `.rnstorybook/main` or `.storybook/main`; NitroUI through `framework.options.openServices: true`.
3. Is the app open, and showing Storybook? A runtime only exists while the app runs.
4. Can the app reach the dev server? Look in the app's logs (Metro, `adb logcat`, Xcode console):
   - React Native logs `[storybook open-services] connected to ws://…` when it joins, `waiting for storybook dev …` while there is no dev server, and `could not reach …` when the socket fails.
   - A physical phone needs the dev server reachable on the network: start `storybook dev --host 0.0.0.0` (or set `deviceHost` in the RN option).
   - The Android emulator reaches the host at `10.0.2.2`; the integrations handle that.

## A runtime is listed but offline

The dev server marks a runtime offline 15 s after its last heartbeat (sent every 5 s). Causes: the app was closed or backgrounded, the JS was paused in a debugger, or the network dropped. Reopening the app brings it back online under the same id. Offline runtimes stay in `list` until the dev server restarts.

## A web runtime is offline or missing

- `web-…-ui-…` runtimes are Storybook UI tabs. They exist only while the user has the "Agents" toolbar toggle on (or opened the UI with `?headless=1`), and go offline the moment it is switched off. Ask the user; don't reopen it yourself.
- `runtime launch --platform web` reuses any online web runtime, including a UI tab. Pass `--fresh true --launcherId headless-browser` for a headless page of your own.
- The `headless-browser` launcher needs Chrome, Chromium or Edge; set `CHROME_PATH` if it is installed somewhere unusual.
- The web runtime only runs in `storybook dev`, not in a static build.

## `render` returns `timeout`

- `runtime state` shows the phase. Stuck in `loading` or `rendering` means the story never finished, for example a loader that never resolves or a play function waiting on something.
- Some stories are slow on first render (fonts, images). Retry with `--timeoutMs 60000`.
- A red screen or JS error overlay on the device blocks rendering; look at the device.

## `render` returns `errored`

The message in `error` comes from the story or its play function. Check `docs show-story --storyId …` for the story's args and source, and fix the args you passed or the story.

## Args do not seem to apply

- `set-args` (and `render --args`) merge into the story's current args, and those stay in place while the app runs, including after `--remount`. To undo a change, set the arg back to its default explicitly (`docs show-story` lists the defaults), or reload the app.
- Args that the component gets as functions or elements (callbacks, `fn()` spies, children) cannot be sent over JSON; `state` shows them as `"[function name]"` or `"[element]"`.

## `launch` fails or never connects

- The error includes the launcher command's output when it exits non-zero. Read it: missing simulator, build failure, no Metro.
- `launch` only starts things; the app must also enable the add-on and reach the dev server. If the app opens but never connects, go through "`runtime list` is empty" above.
- If launch timed out while a build was still running, wait for the build and run `runtime wait --platform <platform>`.

## After restarting `storybook dev`

The dev server has a new token and forgets runtimes. Apps reconnect on their own (React Native asks Metro for the new token; NitroUI reloads its JS) and announce themselves. Run `runtime wait` before the next render.
