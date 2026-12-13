import { IncomingMessage, ServerResponse } from 'node:http';
import { C as CommandLauncherConfig } from './launchers-DwShsDxq.js';
import './definitions-BMbqPsQK.js';
import 'storybook/open-service';
import 'valibot';

type HeadlessAddonOptions = {
    /** Shell-command launchers, e.g. `{ id: 'expo-ios', platform: 'ios', command: 'npx expo run:ios' }`. */
    launchers?: CommandLauncherConfig[];
    /** Serve the MCP endpoint at /headless/mcp. Default true. */
    mcp?: boolean;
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
type App = {
    use: (path: string, handler: (req: IncomingMessage, res: ServerResponse, next?: () => void) => void) => unknown;
};
/** Dev server only: the offline sweep and the MCP endpoint must not run in the attached CLI. */
declare const experimental_devServer: (app: App, options?: PresetOptions) => Promise<App>;

export { type HeadlessAddonOptions, experimental_devServer, services };
