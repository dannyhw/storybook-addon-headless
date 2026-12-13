import {
  commandLauncher
} from "./chunk-375VINYU.js";

// src/web-launcher.ts
import { existsSync, mkdtempSync, rmSync } from "fs";
import { tmpdir } from "os";
import { delimiter, join } from "path";
var CANDIDATES = {
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary"
  ],
  linux: ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge"],
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  ]
};
var onPath = (name) => (process.env.PATH ?? "").split(delimiter).map((dir) => join(dir, name)).find((file) => existsSync(file));
function findChrome(env = process.env, platform = process.platform) {
  if (env.CHROME_PATH) return env.CHROME_PATH;
  for (const candidate of CANDIDATES[platform] ?? []) {
    const found = candidate.includes("/") || candidate.includes("\\") ? existsSync(candidate) ? candidate : void 0 : onPath(candidate);
    if (found) return found;
  }
  return void 0;
}
var quote = (value) => process.platform === "win32" ? `"${value}"` : `'${value.replaceAll("'", `'\\''`)}'`;
function headlessBrowserLauncher(options = {}) {
  const id = options.id ?? "headless-browser";
  return {
    id,
    platforms: ["web"],
    description: `Opens this Storybook's iframe.html in ${options.headed ? "" : "headless "}Chrome as a web runtime. \`device\`: a story id to open first.`,
    launch: async (ctx) => {
      const executable = options.executable ?? findChrome();
      if (!executable) {
        throw new Error(
          "No Chrome, Chromium or Edge found for the headless-browser launcher. Install one or set CHROME_PATH to the browser executable."
        );
      }
      if (!ctx.storybookUrl) throw new Error("This Storybook's URL is not known yet; try again once `storybook dev` has started.");
      const profile = mkdtempSync(join(tmpdir(), "storybook-headless-"));
      const page = `${ctx.storybookUrl}/iframe.html${ctx.device ? `?id=${encodeURIComponent(ctx.device)}&viewMode=story` : ""}`;
      const flags = [
        ...options.headed ? [] : ["--headless=new"],
        `--user-data-dir=${profile}`,
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-background-timer-throttling",
        "--disable-renderer-backgrounding",
        "--window-size=1280,800",
        ...options.args ?? []
      ];
      const outcome = await commandLauncher({
        id,
        platform: "web",
        command: [quote(executable), ...flags.map(quote), quote(page)].join(" "),
        mode: "background"
      }).launch(ctx);
      const cleanup = () => rmSync(profile, { recursive: true, force: true });
      outcome?.failure?.catch(cleanup);
      process.once("exit", cleanup);
      return { ...outcome, detail: `opened ${page} in ${options.headed ? "" : "headless "}${executable.split(/[\\/]/).pop()}` };
    }
  };
}

export {
  findChrome,
  headlessBrowserLauncher
};
