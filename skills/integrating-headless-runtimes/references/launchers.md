# Launchers

A launcher lets `runtime launch --platform <p>` start a runtime from nothing: boot a simulator or emulator, start the bundler, build and install the app if needed, and open it pointed at this Storybook. Launchers run on the dev server's machine, never on a device.

A launcher only has to **start** things. The router then waits for the runtime to announce itself, so `launch` returning means "connected and ready to render". If an online runtime on that platform already exists, `launch` returns it without running anything, unless `fresh` is set.

## Built in: `headless-browser`

Registered by the add-on unless `web: false` or `web.launcher: false`. `runtime launch --platform web` opens `<storybook>/iframe.html` in headless Chrome with a fresh profile (removed when it exits), and the page connects as a `web` runtime. `--device <storyId>` opens that story first. It looks for `CHROME_PATH`, then Chrome, Chromium or Edge in the usual places. Options: `web.launcher: { executable, args, headed: true }` (`headed` shows the window). Frameworks can register it themselves with `headlessBrowserLauncher()` from `storybook-addon-headless/server`.

## Command launchers (from `main.ts`)

The simplest form: a shell command in the add-on's options.

```ts
addons: [
  {
    name: 'storybook-addon-headless',
    options: {
      launchers: [
        {
          id: 'my-app-ios',
          platform: 'ios',                 // or ['ios', 'android']
          description: 'Opens the dev client on an iOS simulator, building it if needed',
          command: 'sh ./scripts/launch-ios.sh {device}',
          cwd: process.cwd(),              // optional
          env: { EXPO_PUBLIC_STORYBOOK_ENABLED: 'true' }, // optional, merged into process.env
          mode: 'background',              // default; or 'exit'
        },
        {
          id: 'web',
          platform: 'web',
          command: 'open "{storybookUrl}/iframe.html?id=example-button--primary"',
          mode: 'exit',
        },
      ],
    },
  },
],
```

| field | meaning |
| ----- | ------- |
| `id` | Shown in `runtime launchers`; picked with `--launcherId`. |
| `platform` | Platforms it serves. `launch --platform x` takes the first launcher listing `x`. |
| `command` | Run through a shell. `{device}` becomes the `--device` value (empty when not given) and `{storybookUrl}` this Storybook's URL, which is also in the `STORYBOOK_URL` environment variable. |
| `mode: 'background'` | The command keeps running (Metro, `expo run`, a watcher). It is stopped when Storybook stops. If it exits non-zero before the runtime connects, `launch` fails with its last output. |
| `mode: 'exit'` | The command must exit 0 before the router starts waiting (a script that opens an app and returns). |

Commands run in their own process group, and stopping one signals the whole group, so a bundler started by `sh -c` is stopped too. Children are stopped on Storybook's exit, SIGINT and SIGTERM.

### Writing the launch script

A good script is idempotent and fast when things are already running. The React Native example's `examples/expo-example/scripts/launch-ios.sh` does:

1. Reuse Metro if `http://localhost:8081/status` answers `packager-status:running`, else start `npx expo start --dev-client` in the background and wait for it.
2. Boot the requested simulator (`xcrun simctl bootstatus <udid> -b`), or use the booted one.
3. If the app is installed, open it with its dev-client deep link pointed at Metro; otherwise build it with `npx expo run:ios --no-bundler`.
4. If it started Metro, `wait` on it, so the launcher (background mode) keeps Metro alive and stops it with Storybook.

The app must already have open services enabled; the launcher does not configure the app.

## Programmatic launchers (from a framework preset)

Frameworks register launchers in code, from their preset's `services` hook:

```ts
import { registerLauncher, type Launcher } from 'storybook-addon-headless/server';

const launcher: Launcher = {
  id: 'my-framework',
  platforms: ['ios', 'android'],
  description: 'Boots a device, installs and opens the app on this Storybook. `device`: name or serial.',
  async launch({ platform, device, storybookUrl, signal, log }) {
    // start things; honour `signal` (aborted on timeout); `log` goes to the dev server log
    return {
      runtimeId: 'android-emulator-5554', // optional: the id you expect, so launch waits for exactly it
      detail: 'opened on emulator-5554',  // optional: shown to the agent
      failure,                            // optional: a promise that rejects if a background step fails later
    };
  },
};
registerLauncher(launcher);
```

- `registerLauncher` replaces a launcher with the same id. `getLaunchers` and `describeLaunchers` are also exported from `storybook-addon-headless/server`.
- The registry lives on `globalThis`, so launchers registered by a framework preset and by the add-on's options share it, even with two copies of the add-on loaded.
- `commandLauncher(config)` builds a `Launcher` from the same config as the `main.ts` option, for frameworks that want a command launcher with computed values.
- NitroUI's `src/server/headless-launcher.ts` is a full example: it spawns its CLI with `--json`, resolves on the `launched` event with the expected runtime id, and rejects `failure` if the CLI later exits non-zero.

## Timeouts

`launch` waits up to `timeoutMs` (default 10 minutes) for the runtime, and aborts the launcher's `signal` when time runs out. First builds of native apps can take several minutes; pass a larger `--timeoutMs` when needed.
