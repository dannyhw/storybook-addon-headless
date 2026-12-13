import { experimental_registerService, registerToolset } from 'storybook/internal/core-server';

import { HEARTBEAT_INTERVAL_MS } from './definitions.ts';
import { registerRouter } from './router.ts';
import { createRuntimeToolset } from './toolset.ts';

let handle: ReturnType<typeof registerRouter> | undefined;

/**
 * Runs in the dev server and in the attached `storybook tools` CLI. The CLI is delegated, so the
 * handlers registered here only run in the dev server; in the CLI the router routes calls there.
 */
export const services = async () => {
  handle ??= registerRouter(experimental_registerService);
  registerToolset(createRuntimeToolset());
};

/** Dev server only: the offline sweep must not run in the attached CLI. */
export const experimental_devServer = async (app: unknown) => {
  const timer = setInterval(() => void handle?.sweep(), HEARTBEAT_INTERVAL_MS);
  timer.unref?.();
  return app;
};
