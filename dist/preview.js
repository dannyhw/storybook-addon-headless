import {
  startWebRuntime
} from "./chunk-DOGRJWRM.js";
import "./chunk-BJCDWV6V.js";
import "./chunk-VLKVCORO.js";
import "./chunk-W5QDDXLE.js";
import "./chunk-GMKVSJOA.js";
import "./chunk-PKBMQBKP.js";

// src/preview.ts
import { addons, registerService } from "storybook/preview-api";
var scope = globalThis;
var isEmbedded = () => {
  try {
    return scope.window !== void 0 && scope.window.parent !== scope.window;
  } catch {
    return true;
  }
};
var config = scope.__STORYBOOK_ADDON_HEADLESS__?.web;
var whenPreview = async (timeoutMs = 3e4) => {
  const deadline = Date.now() + timeoutMs;
  while (!scope.__STORYBOOK_PREVIEW__) {
    if (Date.now() > deadline) return void 0;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return scope.__STORYBOOK_PREVIEW__;
};
if (config !== false && scope.CONFIG_TYPE === "DEVELOPMENT" && scope.document !== void 0 && !scope.__STORYBOOK_ADDON_HEADLESS_WEB_STARTED__) {
  scope.__STORYBOOK_ADDON_HEADLESS_WEB_STARTED__ = true;
  void whenPreview().then((preview) => {
    if (!preview) return console.warn("[storybook-addon-headless] no Storybook preview on this page; the web runtime did not start.");
    startWebRuntime({
      preview,
      channel: addons.getChannel(),
      registerService,
      embedded: isEmbedded(),
      storage: scope.sessionStorage,
      userAgent: scope.navigator?.userAgent,
      path: scope.location?.pathname,
      options: config ?? {}
    });
  });
}
