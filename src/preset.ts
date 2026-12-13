import type { IncomingMessage, ServerResponse } from 'node:http';

import { experimental_registerService, getService, registerToolset } from 'storybook/internal/core-server';

import { HEARTBEAT_INTERVAL_MS } from './definitions.ts';
import { type CommandLauncherConfig, commandLauncher, registerLauncher } from './launchers.ts';
import { MCP_PATH, createMcpHandler } from './mcp.ts';
import { registerRouter } from './router.ts';
import { createRuntimeToolset } from './toolset.ts';

export type HeadlessAddonOptions = {
  /** Shell-command launchers, e.g. `{ id: 'expo-ios', platform: 'ios', command: 'npx expo run:ios' }`. */
  launchers?: CommandLauncherConfig[];
  /** Serve the MCP endpoint at /headless/mcp. Default true. */
  mcp?: boolean;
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
};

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
