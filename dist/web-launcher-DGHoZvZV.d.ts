import { g as LauncherInfo } from './definitions-DEXPbTIX.js';

/**
 * Launchers start runtimes from nothing: boot a simulator or emulator, build and install the app if
 * needed, and open it pointed at this Storybook. They run on the dev server's machine, never on a
 * device. A launcher only has to start things; the router then waits for the runtime to announce
 * itself, so "launched" always means "connected and ready to render".
 *
 * Frameworks register programmatic launchers from their preset (`registerLauncher`); projects can
 * declare command launchers in the add-on's options:
 *
 *   addons: [{ name: 'storybook-addon-headless', options: { launchers: [
 *     { id: 'expo-ios', platform: 'ios', command: 'npx expo run:ios --no-bundler' },
 *   ] } }]
 */
type LaunchContext = {
    platform: string;
    device?: string;
    /** This Storybook's URL, e.g. http://localhost:6006. */
    storybookUrl?: string;
    signal: AbortSignal;
    log: (line: string) => void;
};
type LaunchOutcome = {
    /** The runtime id the launcher expects to connect, if it knows it. */
    runtimeId?: string;
    detail?: string;
    /** Rejects if the launch fails after `launch` resolved (a background build that exits non-zero). */
    failure?: Promise<never>;
};
type Launcher = {
    id: string;
    platforms: string[];
    description: string;
    launch: (ctx: LaunchContext) => Promise<LaunchOutcome | void>;
};
declare function registerLauncher(launcher: Launcher): void;
declare function getLaunchers(): Launcher[];
declare function describeLaunchers(): LauncherInfo[];
type CommandLauncherConfig = {
    id: string;
    platform: string | string[];
    /** Shell command. `{device}` and `{storybookUrl}` are substituted. */
    command: string;
    cwd?: string;
    env?: Record<string, string>;
    description?: string;
    /**
     * `background` (default): the command keeps running (a bundler, `expo run`) and is stopped with
     * Storybook. `exit`: the command must exit 0 before the router starts waiting.
     */
    mode?: 'background' | 'exit';
};
declare function commandLauncher(config: CommandLauncherConfig): Launcher;

/** The browser to launch: `CHROME_PATH`, else the first known install found. */
declare function findChrome(env?: NodeJS.ProcessEnv, platform?: NodeJS.Platform): string | undefined;
type HeadlessBrowserLauncherOptions = {
    id?: string;
    /** Browser executable. Defaults to `CHROME_PATH` or a found Chrome, Chromium or Edge. */
    executable?: string;
    /** Extra browser flags. */
    args?: string[];
    /** Show the window instead of running headless (handy to watch an agent). Default false. */
    headed?: boolean;
};
declare function headlessBrowserLauncher(options?: HeadlessBrowserLauncherOptions): Launcher;

export { type CommandLauncherConfig as C, type HeadlessBrowserLauncherOptions as H, type LaunchContext as L, type LaunchOutcome as a, type Launcher as b, commandLauncher as c, describeLaunchers as d, findChrome as f, getLaunchers as g, headlessBrowserLauncher as h, registerLauncher as r };
