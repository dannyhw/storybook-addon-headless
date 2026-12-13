/**
 * Preview annotation added by the preset: turns a web preview into a headless runtime (see web.ts).
 * It exports no annotations; importing it starts the runtime, in dev only.
 */
import { addons, registerService } from 'storybook/preview-api';

import { type WebRuntimeOptions, startWebRuntime } from './web.ts';

declare global {
  // eslint-disable-next-line no-var
  var __STORYBOOK_ADDON_HEADLESS__: { web?: WebRuntimeOptions | false } | undefined;
}

const scope = globalThis as any;

const isEmbedded = () => {
  try {
    return scope.window !== undefined && scope.window.parent !== scope.window;
  } catch {
    // A cross-origin parent: still embedded.
    return true;
  }
};

const config = scope.__STORYBOOK_ADDON_HEADLESS__?.web;

/** Annotations can be evaluated before the builder creates the preview; wait for it. */
const whenPreview = async (timeoutMs = 30_000) => {
  const deadline = Date.now() + timeoutMs;
  while (!scope.__STORYBOOK_PREVIEW__) {
    if (Date.now() > deadline) return undefined;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return scope.__STORYBOOK_PREVIEW__;
};

if (
  config !== false &&
  scope.CONFIG_TYPE === 'DEVELOPMENT' &&
  scope.document !== undefined &&
  !scope.__STORYBOOK_ADDON_HEADLESS_WEB_STARTED__
) {
  // Preview annotations can be evaluated again on hot reload; start once per page.
  scope.__STORYBOOK_ADDON_HEADLESS_WEB_STARTED__ = true;
  void whenPreview().then((preview) => {
    if (!preview) return console.warn('[storybook-addon-headless] no Storybook preview on this page; the web runtime did not start.');
    startWebRuntime({
      preview,
      channel: addons.getChannel(),
      registerService,
      embedded: isEmbedded(),
      storage: scope.sessionStorage,
      userAgent: scope.navigator?.userAgent,
      path: scope.location?.pathname,
      options: config ?? {},
    });
  });
}

export {};
