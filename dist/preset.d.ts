import { IncomingMessage, ServerResponse } from 'node:http';
import { C as CommandLauncherConfig, H as HeadlessBrowserLauncherOptions } from './web-launcher-DGHoZvZV.js';
import { W as WebRuntimeOptions } from './web-events-CbM5FRuv.js';
import './definitions-DEXPbTIX.js';
import 'storybook/open-service';
import 'valibot';

type HeadlessAddonOptions = {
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
    web?: false | (WebRuntimeOptions & {
        launcher?: boolean | HeadlessBrowserLauncherOptions;
    });
};
type PresetOptions = HeadlessAddonOptions & {
    port?: number;
    host?: string;
    https?: boolean;
};
/**
 * Runs in the dev server and in the attached `storybook tools` CLI. The CLI is delegated, so the
 * handlers registered here only run in the dev server; in the CLI the router routes calls there.
 */
declare const services: (_value?: unknown, options?: PresetOptions) => Promise<void>;
declare const previewAnnotations: (entries?: string[], options?: PresetOptions) => Promise<string[]>;
declare const managerEntries: (entries?: string[], options?: PresetOptions) => Promise<string[]>;
declare const previewHead: (head?: string, options?: PresetOptions) => Promise<string>;
declare const managerHead: (head?: string, options?: PresetOptions) => Promise<string>;
type App = {
    use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next?: () => void) => void) => unknown;
};
/** Dev server only: the offline sweep and the MCP endpoint must not run in the attached CLI. */
declare const experimental_devServer: (app: App, options?: PresetOptions) => Promise<App>;

export { type HeadlessAddonOptions, experimental_devServer, managerEntries, managerHead, previewAnnotations, previewHead, services };
