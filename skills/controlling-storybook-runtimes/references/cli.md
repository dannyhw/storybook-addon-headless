# `storybook tools runtime` CLI reference

General form:

```sh
npx storybook tools runtime <tool> [--flag value ...] [global options]
```

## Global options (from `storybook tools --help`)

| option | meaning |
| ------ | ------- |
| `--attach` | Require attaching to a running Storybook. Use this for every `runtime` call so a missing dev server is an error, not a silent local fallback. |
| `-p, --port <number>` | Port of a running Storybook; targets that instance directly. Must come before the toolset name: `npx storybook tools -p 6006 runtime list`. |
| `--cwd <path>` | Project directory of the target Storybook (when not running from it). |
| `-c, --config-dir <dir>` | Storybook config directory (`.storybook`, `.rnstorybook`, ...). |
| `--input <object>` | All arguments as one raw JSON object. Individual `--key value` flags override entries of `--input`. |
| `--json` | Print the structured result as JSON instead of markdown. |
| `-o, --output <path>` | Write the result to a file. |
| `-h, --help` | List tools, or show one tool's arguments: `npx storybook tools runtime render --help`. |

Object flags (`--args`, `--globals`) take JSON. Quote them for the shell: `--args '{"label":"Hi","size":"large"}'`. Booleans take `true`/`false`.

## Tools

### `runtime list`

Lists runtimes that have connected since the dev server started, online or not.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--onlineOnly` | boolean | no | Only runtimes heard from in the last 15 s. |

Output per runtime: `runtimeId`, `name`, `platform`, `online`, `capabilities`, number of bundled `stories` (`--json` gives the full list), `connectedAt`.

### `runtime launchers`

Lists the launchers configured in this Storybook (`id`, `platforms`, `description`). No flags.

### `runtime launch`

Starts a runtime with a launcher and resolves once it is connected and ready to render.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--platform` | string | yes | `ios`, `android`, `web`, ... (must match a launcher's platform). |
| `--launcherId` | string | no | A specific launcher from `runtime launchers`; otherwise the first for the platform. |
| `--device` | string | no | Launcher-specific device: simulator UDID or name, emulator serial, AVD name. |
| `--fresh` | boolean | no | Start a new runtime even if one on that platform is online. |
| `--timeoutMs` | number | no | How long to wait for the runtime to connect. Default 10 minutes. |

Returns the runtime, which launcher ran, and whether an online runtime was reused. If the launcher's command fails (exits non-zero), the error includes its output.

### `runtime wait`

Waits until a runtime is online. Use after asking the user to open an app, or after a dev server restart.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--runtimeId` | string | no | Wait for this runtime. |
| `--platform` | string | no | Wait for any runtime on this platform. |
| `--timeoutMs` | number | no | Default 10 minutes. |

With neither id nor platform, waits for any runtime.

### `runtime render`

Shows a story on a runtime and waits for the render to finish.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--storyId` | string | yes | e.g. `example-button--primary`. |
| `--runtimeId` | string | no | Required when several runtimes are online, unless you use the broadcast flags below. |
| `--args` | object | no | Args to apply to the story for this render. |
| `--globals` | object | no | Globals to apply before rendering. |
| `--remount` | boolean | no | Remount the story if it is already shown (resets component state, reruns play). Without it, rendering the story the runtime already shows returns `rendered` at once, only applying `--args`/`--globals`. |
| `--timeoutMs` | number | no | Default 15000, max 120000. |

### `runtime set-args`

Updates args on the story a runtime shows (or `--storyId`) and waits for the re-render.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--args` | object | yes | Args to merge into the story's current args. |
| `--storyId` | string | no | Defaults to the story the runtime shows. |
| `--runtimeId` | string | no | |
| `--timeoutMs` | number | no | Default 15000, max 120000. |

### `runtime set-globals`

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--globals` | object | yes | e.g. `{"theme":"dark","locale":"fr"}`. Only globals the project defines have an effect. |
| `--runtimeId` | string | no | |

Returns the runtime's globals after the update.

### `runtime state`

What a runtime shows now: `storyId`, `args`, `globals`, `phase` (render phase, e.g. `rendering`, `playing`, `finished`, `errored`), `error`, `updatedAt`.

| flag | type | required | meaning |
| ---- | ---- | -------- | ------- |
| `--runtimeId` | string | no | |

## Broadcast flags (render, set-args, set-globals, state)

Instead of `--runtimeId`, these four tools take flags that send the call to several runtimes in parallel:

| flag | type | meaning |
| ---- | ---- | ------- |
| `--all` | boolean | Every online runtime. A bare `--all` means `true`. |
| `--platform` | string | Every online runtime on this platform. Alone, it already broadcasts; with `--all` it narrows it. |
| `--runtimeIds` | list | These runtimes: `a,b` or `'["a","b"]'`. Unknown or offline ids get a failed entry; the others still run. |

The result is `{ results: [{ runtimeId, ok, result?, error? }] }`, where `result` is what the single-runtime call returns (a render result, `{ globals }`, or the state). The call's `ok` is true only when every entry is. The markdown starts with `N runtimes[, M failed]:` and has one line per runtime.

Rejected combinations: `--runtimeId` with any broadcast flag, and `--runtimeIds` with `--platform`. With no matching online runtime (`--platform web` and no web runtime), the call fails with "No web runtime is online".

## Related tools from Storybook itself

- `docs list`: every component and story id. Use it to find `--storyId` values.
- `docs show --id <component>`: a component's docs and stories.
- `docs show-story --storyId <id>`: one story's docs, args and source.

## Examples

```sh
# What is connected?
npx storybook tools runtime list --attach

# Open a headless browser runtime
npx storybook tools -p 6006 runtime launch --platform web

# Start an iOS app from nothing (reuses a running one)
npx storybook tools runtime launch --platform ios --attach

# Render on a specific Android emulator with args and a dark theme
npx storybook tools runtime render --attach \
  --runtimeId android-emulator-5558 \
  --storyId example-button--primary \
  --args '{"label":"Checkout"}' --globals '{"theme":"dark"}'

# Tweak and check
npx storybook tools runtime set-args --attach --args '{"disabled":true}'
npx storybook tools runtime state --attach --json

# The same story on every device at once, then what each one shows
npx storybook tools runtime render --attach --all --storyId example-button--primary
npx storybook tools runtime state --attach --all --json

# Dark theme on every Android device
npx storybook tools runtime set-globals --attach --platform android --globals '{"theme":"dark"}'

# Two specific runtimes
npx storybook tools runtime set-args --attach --runtimeIds ios-phone-27.0,android-emulator-5558 --args '{"label":"Pay"}'

# Complex input in one object
npx storybook tools runtime render --attach --input '{"storyId":"example-card--long","args":{"items":[1,2,3]}}'
```
