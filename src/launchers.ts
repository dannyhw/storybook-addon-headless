import { type ChildProcess, spawn } from 'node:child_process';

import type { LauncherInfo } from './definitions.ts';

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

export type LaunchContext = {
  platform: string;
  device?: string;
  /** This Storybook's URL, e.g. http://localhost:6006. */
  storybookUrl?: string;
  signal: AbortSignal;
  log: (line: string) => void;
};

export type LaunchOutcome = {
  /** The runtime id the launcher expects to connect, if it knows it. */
  runtimeId?: string;
  detail?: string;
  /** Rejects if the launch fails after `launch` resolved (a background build that exits non-zero). */
  failure?: Promise<never>;
};

export type Launcher = {
  id: string;
  platforms: string[];
  description: string;
  launch: (ctx: LaunchContext) => Promise<LaunchOutcome | void>;
};

const KEY = Symbol.for('storybook-addon-headless/launchers');
const registry = ((globalThis as any)[KEY] ??= new Map<string, Launcher>()) as Map<string, Launcher>;

export function registerLauncher(launcher: Launcher) {
  registry.set(launcher.id, launcher);
}

export function getLaunchers(): Launcher[] {
  return [...registry.values()];
}

export function describeLaunchers(): LauncherInfo[] {
  return getLaunchers().map(({ id, platforms, description }) => ({ id, platforms, description }));
}

export function clearLaunchers() {
  registry.clear();
}

export type CommandLauncherConfig = {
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

const children = new Set<ChildProcess>();

/**
 * Commands run through a shell, and on Linux `sh -c` does not always exec into the command, so
 * killing the shell would leave the real process (a bundler, an app) running. Each command gets
 * its own process group, and stopping it signals the whole group.
 */
const stop = (child: ChildProcess) => {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (process.platform !== 'win32' && child.pid) process.kill(-child.pid, 'SIGTERM');
    else child.kill();
  } catch {
    child.kill();
  }
};
let cleanupInstalled = false;
const installCleanup = () => {
  if (cleanupInstalled) return;
  cleanupInstalled = true;
  const stopAll = () => {
    for (const child of children) stop(child);
  };
  process.once('exit', stopAll);
  process.once('SIGINT', () => {
    stopAll();
    process.exit(130);
  });
  process.once('SIGTERM', () => {
    stopAll();
    process.exit(143);
  });
};

export function commandLauncher(config: CommandLauncherConfig): Launcher {
  const platforms = Array.isArray(config.platform) ? config.platform : [config.platform];
  return {
    id: config.id,
    platforms,
    description: config.description ?? `Runs \`${config.command}\``,
    launch: (ctx) =>
      new Promise<LaunchOutcome>((resolve, reject) => {
        installCleanup();
        let fail!: (error: Error) => void;
        const failure = new Promise<never>((_, r) => {
          fail = r;
        });
        failure.catch(() => {});
        const command = config.command
          .replaceAll('{device}', ctx.device ?? '')
          .replaceAll('{storybookUrl}', ctx.storybookUrl ?? '');
        const child = spawn(command, {
          shell: true,
          cwd: config.cwd,
          env: { ...process.env, ...config.env, STORYBOOK_URL: ctx.storybookUrl ?? '' },
          stdio: ['ignore', 'pipe', 'pipe'],
          detached: process.platform !== 'win32',
        });
        children.add(child);
        const tail: string[] = [];
        const collect = (d: Buffer) => {
          for (const line of d.toString().split('\n')) {
            if (!line.trim()) continue;
            tail.push(line);
            if (tail.length > 40) tail.shift();
            ctx.log(line);
          }
        };
        child.stdout!.on('data', collect);
        child.stderr!.on('data', collect);
        ctx.signal.addEventListener('abort', () => stop(child), { once: true });
        child.on('error', (error) => {
          children.delete(child);
          reject(error);
        });
        child.on('exit', (code) => {
          children.delete(child);
          if (config.mode === 'exit') {
            if (code === 0) resolve({ detail: `\`${command}\` exited 0` });
            else reject(new Error(`\`${command}\` exited ${code}:\n${tail.join('\n')}`));
          } else if (code !== 0 && code !== null) {
            fail(new Error(`\`${command}\` exited ${code} before the runtime connected:\n${tail.join('\n')}`));
          }
        });
        if (config.mode !== 'exit') resolve({ detail: `started \`${command}\` (pid ${child.pid})`, failure });
      }),
  };
}
