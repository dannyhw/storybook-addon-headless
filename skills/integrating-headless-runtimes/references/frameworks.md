# Enabling headless runtimes in a framework

Both integrations are experimental branches as of December 2026:

- React Native Storybook: `feat/open-services` (storybookjs/react-native PR #999).
- NitroUI Storybook: `feat/open-services` (dannyhw/storybook-nitroui PR #72).

Check that the installed version has the option before you configure it (search the package for `experimental_openServices` or `openServices`).

## React Native Storybook (`@storybook/react-native`)

The app joins `storybook dev` as a runtime. React Native Storybook projects usually run `storybook dev` through a web framework (`@storybook/react-native-web-vite`) or the RN server add-on; that dev server is what the app connects to.

1. Install the add-on in the app (dev dependency) and Storybook 11 for the dev server:

   ```sh
   npm install -D storybook-addon-headless@github:dannyhw/storybook-addon-headless#<commit>
   ```

2. Add it to the dev server's `main.ts` (`.storybook/main.ts` or `.rnstorybook/main.ts`, whichever `storybook dev` uses), with launchers if wanted (see launchers.md):

   ```ts
   addons: ['storybook-addon-headless'],
   ```

3. Turn the option on in `metro.config.js`:

   ```js
   module.exports = withStorybook(config, {
     experimental_openServices: true,
     // or: { storybookUrl: 'http://localhost:6006', deviceHost: '192.168.1.20', runtimeId: 'my-ipad' }
   });
   ```

   | option | default | meaning |
   | ------ | ------- | ------- |
   | `storybookUrl` | `http://localhost:6006` | Which `storybook dev` to join. |
   | `deviceHost` | host the bundle came from | Host the app uses to reach the dev server, for physical devices on another network path. |
   | `runtimeId` | platform + idiom/model + OS version, e.g. `ios-phone-27.0` | Set it when two devices would get the same default id. |

4. Restart Metro (the option changes the generated `storybook.requires`) and reload the app.

How it works:

- Metro serves `GET /storybook/open-services`, which reads the running dev server's URL and token from its instance record in `~/.storybook/instances/` on every request. The token changes with every `storybook dev` run, so it is never in the bundle.
- The app asks Metro for the token before every connection attempt. It tries the host it loaded its bundle from first, then `localhost`. On Android it presents a localhost Origin so the dev server accepts `10.0.2.2`.
- It polyfills `crypto.getRandomValues` (with `Math.random`) and `structuredClone` when missing. The fallback random source is visible to the rest of the app: don't turn the option on in builds that need secure random numbers.
- Service traffic uses its own channel; the on-device UI and the preview keep the app's channel. Handlers drive the preview directly (`onSetCurrentStory`, `onUpdateArgs`, ...), so the on-device UI follows.
- After Fast Refresh changes the story list, the app re-announces its stories. After a `storybook dev` restart it reconnects and announces again without a reload.

App logs start with `[storybook open-services]`.

## NitroUI Storybook (`storybook-nitroui`)

1. Install the add-on next to `storybook-nitroui`.
2. Turn the framework option on in `.storybook/main.ts`:

   ```ts
   framework: { name: 'storybook-nitroui', options: { openServices: true } },
   ```

   This includes the add-on's preset (router, `runtime` toolset, `/headless/mcp`) and a `nitro-storybook` launcher for `ios` and `android`. Don't also list the add-on in `addons`.

How it works:

- The device joins `/storybook-server-channel` through NitroUI's relay port over a `nitro-networking` socket, reading the token from `GET /storybook-nitroui/api/server-channel` before each attempt.
- The runtime id is the NitroUI device key with `:` replaced by `-`, e.g. `android-emulator-5558`.
- Handlers drive NitroUI's `ManagerStore`, the same path as the relay's own `render`. The existing `nitroui` toolset keeps working next to `runtime`.
- `runtime launch --platform ios|android [--device <name|UDID|serial|AVD>]` runs `nitro-storybook <platform> --url <storybook>`, which boots, builds when native code changed, installs and opens the app.
- A `storybook dev` restart restarts NitroUI's dev server too, and the app reloads its JS and rejoins.

## Any other framework

If a framework has no option yet, write a small integration with the client API: see runtime-adapter.md. The React Native integration (`packages/react-native/src/openServices/index.ts`, about 250 lines) and NitroUI's (`src/remote/openServices.ts`, about 120 lines) are complete examples.
