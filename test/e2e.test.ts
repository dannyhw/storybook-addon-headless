import { type ChildProcess, spawn } from 'node:child_process';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';

import { getServerChannel, getService } from 'storybook/internal/core-server';
import { getToolset } from 'storybook/open-service';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { services } from '../src/preset.ts';

const TOKEN = 'e2e-token';
const deviceScript = fileURLToPath(new URL('./fixtures/device.ts', import.meta.url));

let server: Server;
let channel: ReturnType<typeof getServerChannel>;
let port: number;
const devices: ChildProcess[] = [];

const startDevice = (runtimeId: string, platform: string) =>
  new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn(process.execPath, [deviceScript], {
      env: { ...process.env, PORT: String(port), TOKEN, RUNTIME_ID: runtimeId, PLATFORM: platform },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    devices.push(child);
    let out = '';
    const onData = (d: Buffer) => {
      out += d.toString();
      if (out.includes(`[device] ${runtimeId} ready`)) resolve(child);
    };
    child.stdout!.on('data', onData);
    child.stderr!.on('data', (d) => {
      out += d.toString();
    });
    child.on('exit', (code) => reject(new Error(`device ${runtimeId} exited ${code}:\n${out}`)));
    setTimeout(() => reject(new Error(`device ${runtimeId} not ready:\n${out}`)), 20_000);
  });

const canvasOf = (runtimeId: string) =>
  new Promise<string>((resolve) => {
    const listener = (p: { runtimeId: string; html: string }) => {
      if (p.runtimeId !== runtimeId) return;
      channel.off('headless-test/canvas', listener);
      resolve(p.html);
    };
    channel.on('headless-test/canvas', listener);
    channel.emit('headless-test/canvas?');
  });

const router = () => getService('headless/runtimes') as any;

beforeAll(async () => {
  server = createServer();
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  port = (server.address() as AddressInfo).port;
  channel = getServerChannel(server, { token: TOKEN } as any);
  await services(); // the add-on's real preset hook, on the real server registry
  await startDevice('android-1', 'android');
  await startDevice('ios-1', 'ios');
});

afterAll(async () => {
  devices.forEach((d) => d.kill());
  await new Promise<void>((r) => server.close(() => r()));
});

describe('headless storybook, end to end', () => {
  it('lists both runtimes as online, with their bundled stories', async () => {
    const list = await router().commands.list({});
    expect(list.map((r: any) => [r.runtimeId, r.platform, r.online]).sort()).toEqual([
      ['android-1', 'android', true],
      ['ios-1', 'ios', true],
    ]);
    expect(list[0].stories).toContain('button--primary');
  });

  it('renders a story on exactly the runtime asked for, through the real PreviewWithSelection', async () => {
    const { runtimeId, result } = await router().commands.render({ runtimeId: 'android-1', storyId: 'button--primary' });
    expect(runtimeId).toBe('android-1');
    expect(result.status).toBe('rendered');
    expect(await canvasOf('android-1')).toBe('<button>Primary</button>');
    expect(await canvasOf('ios-1')).toBe('');
  });

  it('applies args on render, and the runtime state syncs back to the server', async () => {
    const { result } = await router().commands.render({ runtimeId: 'android-1', storyId: 'button--disabled', args: { label: 'Buy' } });
    expect(result.status).toBe('rendered');
    expect(await canvasOf('android-1')).toBe('<button disabled>Buy</button>');
    await new Promise((r) => setTimeout(r, 200));
    const { result: state } = await router().commands.state({ runtimeId: 'android-1' });
    expect(state.storyId).toBe('button--disabled');
    expect(state.phase).toBe('finished');
    expect(state.args).toMatchObject({ label: 'Buy', disabled: true });
  });

  it("state carries the new story's own args after switching stories", async () => {
    await router().commands.render({ runtimeId: 'android-1', storyId: 'button--primary' });
    await new Promise((r) => setTimeout(r, 200));
    const { result: state } = await router().commands.state({ runtimeId: 'android-1' });
    expect(state.storyId).toBe('button--primary');
    expect(state.args).toEqual({ label: 'Primary', primary: true });
    await router().commands.render({ runtimeId: 'android-1', storyId: 'button--disabled', args: { label: 'Buy' } });
  });

  it('setArgs re-renders the current story', async () => {
    const { result } = await router().commands.setArgs({ runtimeId: 'android-1', args: { label: 'Again' } });
    expect(result).toMatchObject({ status: 'rendered', storyId: 'button--disabled' });
    expect(await canvasOf('android-1')).toBe('<button disabled>Again</button>');
  });

  it('reports a story that throws as errored', async () => {
    const { result } = await router().commands.render({ runtimeId: 'ios-1', storyId: 'button--broken' });
    expect(result.status).toBe('errored');
    expect(result.error).toContain('boom');
  });

  it('rejects unknown stories and ambiguous targets with agent-facing errors', async () => {
    await expect(router().commands.render({ runtimeId: 'ios-1', storyId: 'nope--story' })).rejects.toThrow(/no story "nope--story" bundled/);
    await expect(router().commands.render({ storyId: 'button--primary' })).rejects.toThrow(/Several runtimes are connected/);
    await expect(router().commands.render({ runtimeId: 'watch-1', storyId: 'button--primary' })).rejects.toThrow(/No runtime "watch-1"/);
  });

  it('works through the runtime toolset (what MCP and the CLI call)', async () => {
    const toolset = getToolset('runtime' as any) as any;
    const ctx = { transport: 'sdk', getService };
    const outcome = await toolset.methods.render.handler({ runtimeId: 'ios-1', storyId: 'button--primary', args: { label: 'Via tool' } }, ctx);
    expect(outcome.ok).toBe(true);
    expect(outcome.markdown).toContain('**rendered**');
    expect(await canvasOf('ios-1')).toBe('<button>Via tool</button>');
  });
});

describe('broadcast to several runtimes', () => {
  const toolset = () => getToolset('runtime' as any) as any;
  const ctx = { transport: 'sdk', getService };

  it('renders on every online runtime at once, with a result per runtime', async () => {
    const { results } = await router().commands.broadcast({ action: 'render', input: { storyId: 'button--primary', args: { label: 'Both' } } });
    expect(results.map((r: any) => [r.runtimeId, r.ok, r.result.status]).sort()).toEqual([
      ['android-1', true, 'rendered'],
      ['ios-1', true, 'rendered'],
    ]);
    expect(await canvasOf('android-1')).toBe('<button>Both</button>');
    expect(await canvasOf('ios-1')).toBe('<button>Both</button>');
  });

  it('narrows to one platform', async () => {
    const { results } = await router().commands.broadcast({ action: 'setArgs', platform: 'ios', input: { args: { label: 'iOS only' } } });
    expect(results.map((r: any) => r.runtimeId)).toEqual(['ios-1']);
    expect(await canvasOf('ios-1')).toBe('<button>iOS only</button>');
    expect(await canvasOf('android-1')).toBe('<button>Both</button>');
    await expect(router().commands.broadcast({ action: 'state', platform: 'web' })).rejects.toThrow(/No web runtime is online/);
  });

  it('reports failures per runtime instead of failing the whole call', async () => {
    const { results } = await router().commands.broadcast({
      action: 'render',
      runtimeIds: ['android-1', 'watch-1', 'android-1'],
      input: { storyId: 'button--broken' },
    });
    expect(results).toHaveLength(2);
    const byId = Object.fromEntries(results.map((r: any) => [r.runtimeId, r]));
    expect(byId['android-1']).toMatchObject({ ok: false, result: { status: 'errored' } });
    expect(byId['watch-1'].ok).toBe(false);
    expect(byId['watch-1'].error).toMatch(/No runtime "watch-1"/);
  });

  it('works through the toolset: all, comma-separated runtimeIds, globals and state', async () => {
    const rendered = await toolset().methods.render.handler({ all: true, storyId: 'button--primary', remount: true }, ctx);
    expect(rendered.ok).toBe(true);
    expect(rendered.data.results).toHaveLength(2);
    expect(rendered.markdown).toMatch(/^2 runtimes:/);

    const globals = await toolset().methods.setGlobals.handler({ runtimeIds: 'android-1, ios-1', globals: { theme: 'dark' } }, ctx);
    expect(globals.ok).toBe(true);
    expect(globals.data.results.every((r: any) => r.result.globals.theme === 'dark')).toBe(true);

    await new Promise((r) => setTimeout(r, 200));
    const state = await toolset().methods.state.handler({ platform: 'android' }, ctx);
    expect(state.data.results).toEqual([expect.objectContaining({ runtimeId: 'android-1', ok: true })]);
    expect(state.data.results[0].result.storyId).toBe('button--primary');

    const broken = await toolset().methods.render.handler({ all: true, storyId: 'button--broken' }, ctx);
    expect(broken.ok).toBe(false);
    expect(broken.markdown).toMatch(/^2 runtimes, 2 failed:/);
  });

  it('rejects mixing one-runtime and several-runtime targets', async () => {
    await expect(toolset().methods.state.handler({ runtimeId: 'ios-1', all: true }, ctx)).rejects.toThrow(/either runtimeId/);
    await expect(toolset().methods.state.handler({ runtimeIds: ['ios-1'], platform: 'ios' }, ctx)).rejects.toThrow(/either runtimeIds or platform/);
  });
});
