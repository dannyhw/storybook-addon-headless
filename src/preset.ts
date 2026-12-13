import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';

import { experimental_registerService, getService, registerToolset } from 'storybook/internal/core-server';

import { HEARTBEAT_INTERVAL_MS } from './definitions.ts';
import { type CommandLauncherConfig, commandLauncher, registerLauncher } from './launchers.ts';
import { MCP_PATH, createMcpHandler } from './mcp.ts';
import { registerRouter } from './router.ts';
import { createRuntimeToolset } from './toolset.ts';
import type { WebRuntimeOptions } from './web-events.ts';
import { type HeadlessBrowserLauncherOptions, headlessBrowserLauncher } from './web-launcher.ts';

export type HeadlessAddonOptions = {
  /** Shell-command launchers, e.g. `{ id: 'expo-ios', platform: 'ios', command: 'npx expo run:ios' }`. */
  launchers?: CommandLauncherConfig[];
  /** Serve the MCP endpoint at /headless/mcp. Default true. */
  mcp?: boolean;
  /**
   * Web previews as runtimes. `standalone` (default true): `iframe.html` pages, e.g. opened by the
   * headless-browser launcher. `manager` (default `'opt-in'`): Storybook UI tabs, when the user turns
   * on the "Agents" toolbar toggle or opens the UI with `?headless=1`; `true` for every tab.
   * `launcher` (default true): register the `headless-browser` launcher (options, or false).
   * `false` turns the web runtime off.
   */
  web?: false | (WebRuntimeOptions & { launcher?: boolean | HeadlessBrowserLauncherOptions });
};

type PresetOptions = HeadlessAddonOptions & { port?: number; host?: string; https?: boolean };

let handle: ReturnType<typeof registerRouter> | undefined;
let storybookUrl: string | undefined;

const log = (line: string) => console.log(`[storybook-addon-headless] ${line}`);

/**
 * Runs in the dev server and in the attached `storybook tools` CLI. The CLI is delegated, so the
 * handlers registered here only run in the dev server; in the CLI the router routes calls there.
 */
export const services = async (_value?: unknown, options: PresetOptions = {}) => {
  handle ??= registerRouter(experimental_registerService, { storybookUrl: () => storybookUrl, log });
  registerToolset(createRuntimeToolset());
  for (const config of options.launchers ?? []) registerLauncher(commandLauncher(config));
  const launcher = options.web === false ? false : (options.web?.launcher ?? true);
  if (launcher) registerLauncher(headlessBrowserLauncher(launcher === true ? {} : launcher));
};

const webConfig = (options: PresetOptions) => {
  if (options.web === false) return false;
  const { launcher: _launcher, ...web } = options.web ?? {};
  return web;
};

/** What the browser side reads: the web runtime options, without server-only parts. */
const configScript = (options: PresetOptions) =>
  `<script>window.__STORYBOOK_ADDON_HEADLESS__ = ${JSON.stringify({ web: webConfig(options) }).replaceAll('<', '\\u003c')};</script>`;

const dist = (file: string) => fileURLToPath(new URL(`./${file}`, import.meta.url));

export const previewAnnotations = async (entries: string[] = [], options: PresetOptions = {}) =>
  webConfig(options) === false ? entries : [...entries, dist('preview.js')];

export const managerEntries = async (entries: string[] = [], options: PresetOptions = {}) => {
  const web = webConfig(options);
  return web === false || web.manager === false ? entries : [...entries, dist('manager.js')];
};

export const previewHead = async (head = '', options: PresetOptions = {}) => `${head}\n${configScript(options)}`;

export const managerHead = async (head = '', options: PresetOptions = {}) => `${head}\n${configScript(options)}`;

type App = { use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next?: () => void) => void) => unknown };

/** Dev server only: the offline sweep and the MCP endpoint must not run in the attached CLI. */
export const experimental_devServer = async (app: App, options: PresetOptions = {}) => {
  if (options.port) storybookUrl = `${options.https ? 'https' : 'http'}://localhost:${options.port}`;
  const timer = setInterval(() => void handle?.sweep(), HEARTBEAT_INTERVAL_MS);
  timer.unref?.();
  if (options.mcp !== false && app?.use) {
    const mcp = createMcpHandler({
      origin: () => storybookUrl ?? 'http://localhost:6006',
      getService: getService as (id: string, options?: unknown) => unknown,
    });
    app.use(MCP_PATH, (req, res) => {
      mcp(req, res).catch((error) => {
        log(`MCP request failed: ${String(error)}`);
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      });
    });
    log(`MCP endpoint at ${storybookUrl ?? ''}${MCP_PATH}`);
  }
  return app;
};
