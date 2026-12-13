/** Server-side API for frameworks and projects: register launchers that start runtimes. */
export { registerLauncher, commandLauncher, getLaunchers, describeLaunchers } from './launchers.ts';
export type { Launcher, LaunchContext, LaunchOutcome, CommandLauncherConfig } from './launchers.ts';
export { createReconnectingTransport } from './transport.ts';
