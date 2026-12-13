/**
 * The web runtime (startWebRuntime) against the real server channel and router, with Storybook's
 * real PreviewWithSelection in child processes: one standalone iframe.html page and one preview
 * inside a (simulated) Storybook UI that the user can switch agent control on and off for.
 */
import { type ChildProcess, spawn } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';

import { getServerChannel, getService } from 'storybook/internal/core-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { services } from '../src/preset.ts';
import { browserName, webRuntimeId } from '../src/web.ts';
import { findChrome, headlessBrowserLauncher } from '../src/web-launcher.ts';

const TOKEN = 'web-token';
const deviceScript = fileURLToPath(new URL('./fixtures/device.ts', import.meta.url));

let server: Server;
let channel: ReturnType<typeof getServerChannel>;
let port: number;
const pages: ChildProcess[] = [];
const output = new Map<string, string>();

const startPage = (runtimeId: string, env: Record<string, string>) =>
  new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn(process.execPath, [deviceScript], {
      env: { ...process.env, PORT: String(port), TOKEN, RUNTIME_ID: runtimeId, ...env },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    pages.push(child);
    output.set(runtimeId, '');
    const collect = (d: Buffer) => output.set(runtimeId, output.get(runtimeId) + d.toString());
    child.stdout!.on('data', (d: Buffer) => {
      collect(d);
      if (output.get(runtimeId)!.includes(`[device] ${runtimeId} ready`)) resolve(child);
    });
    child.stderr!.on('data', collect);
    child.on('exit', (code) => reject(new Error(`page ${runtimeId} exited ${code}:\n${output.get(runtimeId)}`)));
    setTimeout(() => reject(new Error(`page ${runtimeId} not ready:\n${output.get(runtimeId)}`)), 20_000);
  });

const router = () => getService('headless/runtimes') as any;
const online = async () => (await router().commands.list({ onlineOnly: true })).map((r: any) => r.runtimeId).sort();

const until = async (check: () => Promise<boolean> | boolean, what: string, timeoutMs = 10_000) => {
  const deadline = Date.now() + timeoutMs;
  while (!(await check())) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${what}`);
    await new Promise((r) => setTimeout(r, 100));
  }
};

const pageOf = (runtimeId: string) =>
  new Promise<{ html: string; selected: string[] }>((resolve) => {
    const listener = (p: { runtimeId: string; html: string; selected: string[] }) => {
      if (p.runtimeId !== runtimeId) return;
      channel.off('headless-test/canvas', listener);
      resolve(p);
    };
    channel.on('headless-test/canvas', listener);
    channel.emit('headless-test/canvas?');
  });

beforeAll(async () => {
  server = createServer();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  port = (server.address() as AddressInfo).port;
  channel = getServerChannel(server, { token: TOKEN } as any);
  await services();
  await startPage('web-headless-chrome-page1', { WEB_MODE: 'standalone' });
  await startPage('web-chrome-ui-tab1', { WEB_MODE: 'manager', WEB_ENABLED: '0' });
});

afterAll(async () => {
  pages.forEach((p) => p.kill());
  await new Promise<void>((r) => server.close(() => r()));
});

describe('web runtime', () => {
  it('a standalone page connects on its own as a web runtime; a Storybook UI tab waits for the user', async () => {
    await until(async () => (await online()).includes('web-headless-chrome-page1'), 'the standalone page');
    const runtimes = await router().commands.list({});
    const page = runtimes.find((r: any) => r.runtimeId === 'web-headless-chrome-page1');
    expect(page).toMatchObject({ platform: 'web', name: 'Headless Chrome (/iframe.html)', capabilities: ['render', 'args', 'globals'] });
    expect(page.stories).toEqual(['button--broken', 'button--disabled', 'button--primary']);
    expect(runtimes.find((r: any) => r.runtimeId === 'web-chrome-ui-tab1')).toBeUndefined();
  });

  it('renders on the standalone page by driving the preview directly', async () => {
    const { result } = await router().commands.render({ runtimeId: 'web-headless-chrome-page1', storyId: 'button--primary', args: { label: 'Web' } });
    expect(result.status).toBe('rendered');
    expect(await pageOf('web-headless-chrome-page1')).toMatchObject({ html: '<button>Web</button>', selected: [] });
  });

  it('connects a Storybook UI tab when the user turns agent control on, and selects stories through the manager', async () => {
    channel.emit('headless-test/toggle', { runtimeId: 'web-chrome-ui-tab1', on: true });
    await until(async () => (await online()).includes('web-chrome-ui-tab1'), 'the UI tab');
    await until(() => output.get('web-chrome-ui-tab1')!.includes('[device] status online'), 'the online status for the toolbar');
    const info = (await router().commands.list({})).find((r: any) => r.runtimeId === 'web-chrome-ui-tab1');
    expect(info.name).toBe('Storybook UI (Headless Chrome)');

    const { result } = await router().commands.render({ runtimeId: 'web-chrome-ui-tab1', storyId: 'button--disabled' });
    expect(result.status).toBe('rendered');
    // The story went through SELECT_STORY (the manager navigates, so URL and sidebar follow).
    expect(await pageOf('web-chrome-ui-tab1')).toMatchObject({ html: '<button disabled>Off</button>', selected: ['button--disabled'] });

    const args = await router().commands.setArgs({ runtimeId: 'web-chrome-ui-tab1', args: { label: 'Tweaked' } });
    expect(args.result.status).toBe('rendered');
    expect((await pageOf('web-chrome-ui-tab1')).html).toBe('<button disabled>Tweaked</button>');
  });

  it('broadcasts to the page and the UI tab together', async () => {
    const { results } = await router().commands.broadcast({ action: 'render', platform: 'web', input: { storyId: 'button--primary' } });
    expect(results.map((r: any) => [r.runtimeId, r.result?.status]).sort()).toEqual([
      ['web-chrome-ui-tab1', 'rendered'],
      ['web-headless-chrome-page1', 'rendered'],
    ]);
  });

  it('goes offline at once when the user turns agent control off, and comes back under the same id', async () => {
    channel.emit('headless-test/toggle', { runtimeId: 'web-chrome-ui-tab1', on: false });
    await until(async () => !(await online()).includes('web-chrome-ui-tab1'), 'the UI tab to leave', 3_000);
    await expect(router().commands.render({ runtimeId: 'web-chrome-ui-tab1', storyId: 'button--primary' })).rejects.toThrow(
      /turned agent control off/
    );
    // Heartbeats would have kept it online for 15 s; it must stay offline while paused.
    await new Promise((r) => setTimeout(r, 1_200));
    expect(await online()).not.toContain('web-chrome-ui-tab1');

    channel.emit('headless-test/toggle', { runtimeId: 'web-chrome-ui-tab1', on: true });
    await until(async () => (await online()).includes('web-chrome-ui-tab1'), 'the UI tab to come back');
    const { result } = await router().commands.render({ runtimeId: 'web-chrome-ui-tab1', storyId: 'button--disabled' });
    expect(result.status).toBe('rendered');
  });
});

describe('web runtime helpers', () => {
  it('names browsers from the user agent', () => {
    expect(browserName('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0.0.0 Safari/537.36')).toBe('headless-chrome');
    expect(browserName('Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36')).toBe('chrome');
    expect(browserName('Mozilla/5.0 AppleWebKit/537.36 Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0')).toBe('edge');
    expect(browserName('Mozilla/5.0 (Macintosh; rv:140.0) Gecko/20100101 Firefox/140.0')).toBe('firefox');
    expect(browserName('Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15')).toBe('safari');
  });

  it('keeps one runtime id per tab across reloads, separate for pages and UI tabs', () => {
    const store = new Map<string, string>();
    const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) };
    const ua = 'Chrome/140.0.0.0 Safari/537.36';
    const first = webRuntimeId({ storage, userAgent: ua, embedded: false }, () => 0.123456789);
    expect(first).toMatch(/^web-chrome-[a-z0-9]{6}$/);
    expect(webRuntimeId({ storage, userAgent: ua, embedded: false }, () => 0.987654321)).toBe(first);
    expect(webRuntimeId({ storage, userAgent: ua, embedded: true }, () => 0.5)).toMatch(/^web-chrome-ui-[a-z0-9]{6}$/);
  });

  it('finds the browser from CHROME_PATH first, and nothing on an unknown platform', () => {
    expect(findChrome({ CHROME_PATH: '/opt/chrome' }, 'linux')).toBe('/opt/chrome');
    expect(findChrome({}, 'aix' as NodeJS.Platform)).toBeUndefined();
    expect(headlessBrowserLauncher().platforms).toEqual(['web']);
  });

  it('the headless-browser launcher explains a missing browser', async () => {
    const launcher = headlessBrowserLauncher({ executable: '' });
    const ctx = { platform: 'web', storybookUrl: 'http://localhost:6006', signal: new AbortController().signal, log: () => {} };
    await expect(launcher.launch(ctx)).rejects.toThrow(/CHROME_PATH/);
    await expect(headlessBrowserLauncher({ executable: '/bin/true' }).launch({ ...ctx, storybookUrl: undefined })).rejects.toThrow(/URL is not known/);
  });
});
