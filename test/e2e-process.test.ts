/**
 * Everything in separate processes, as in real use: a dev-server process (real channel + the
 * add-on's preset, MCP endpoint and launchers) and device processes that fetch the token from a
 * file on every (re)connect. The test is only an MCP client over HTTP.
 */
import { type ChildProcess, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const serverScript = fileURLToPath(new URL('./fixtures/server.ts', import.meta.url));
const deviceScript = fileURLToPath(new URL('./fixtures/device.ts', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'headless-e2e-'));
const TOKEN_FILE = join(dir, 'instance.json');

const procs: ChildProcess[] = [];
const logs = new Map<ChildProcess, string>();

const start = (script: string, env: Record<string, string>, readyText: string) =>
  new Promise<ChildProcess>((resolve, reject) => {
    const child = spawn(process.execPath, [script], { env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    procs.push(child);
    logs.set(child, '');
    const onData = (d: Buffer) => {
      logs.set(child, logs.get(child) + d.toString());
      if (logs.get(child)!.includes(readyText)) resolve(child);
    };
    child.stdout!.on('data', onData);
    child.stderr!.on('data', onData);
    child.on('exit', (code) => reject(new Error(`${script} exited ${code}:\n${logs.get(child)}`)));
    setTimeout(() => reject(new Error(`${script} not ready:\n${logs.get(child)}`)), 20_000);
  });

const LAUNCHERS = JSON.stringify([
  {
    id: 'fake-phone',
    platform: 'fake',
    description: 'Starts a fake device process',
    command: `"${process.execPath}" "${deviceScript}"`,
    env: { TOKEN_FILE, RUNTIME_ID: 'launched-1', PLATFORM: 'fake' },
  },
]);

const startServer = () => start(serverScript, { TOKEN_FILE, LAUNCHERS }, '[server] ready');

/** Minimal MCP client: initialize once per server, then tools/call over streamable HTTP. */
class Mcp {
  session?: string;
  id = 0;
  constructor(private readonly url: () => string) {}
  async rpc(method: string, params: unknown = {}) {
    const response = await fetch(this.url(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        ...(this.session ? { 'mcp-session-id': this.session } : {}),
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: ++this.id, method, params }),
    });
    this.session = response.headers.get('mcp-session-id') ?? this.session;
    const text = await response.text();
    const json = text.trim().startsWith('{')
      ? JSON.parse(text)
      : JSON.parse(text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).join(''));
    if (json.error) throw new Error(JSON.stringify(json.error));
    return json.result;
  }
  async connect() {
    this.session = undefined;
    await this.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'e2e', version: '0' } });
  }
  call(name: string, args: Record<string, unknown> = {}) {
    return this.rpc('tools/call', { name, arguments: args }) as Promise<{ content: { text: string }[]; structuredContent?: any; isError?: boolean }>;
  }
}

const port = () => JSON.parse(readFileSync(TOKEN_FILE, 'utf8')).port as number;
const mcp = new Mcp(() => `http://127.0.0.1:${port()}/headless/mcp`);
let server: ChildProcess;

beforeAll(async () => {
  server = await startServer();
  await mcp.connect();
});

afterAll(() => {
  for (const p of procs) p.kill();
});

describe('headless storybook across processes, over MCP', () => {
  it('serves the runtime tools over MCP', async () => {
    const { tools } = await mcp.rpc('tools/list');
    const names = tools.map((t: { name: string }) => t.name);
    expect(names).toEqual(expect.arrayContaining(['runtime-list', 'runtime-launch', 'runtime-launchers', 'runtime-wait', 'runtime-render', 'runtime-set-args', 'runtime-state']));
    const render = tools.find((t: { name: string }) => t.name === 'runtime-render');
    expect(Object.keys(render.inputSchema.properties)).toEqual(expect.arrayContaining(['runtimeId', 'all', 'platform', 'runtimeIds']));
  });

  it('refuses browser requests from other origins', async () => {
    const response = await fetch(`http://127.0.0.1:${port()}/headless/mcp`, { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' });
    expect(response.status).toBe(403);
  });

  it('launches a runtime from nothing, waits for it, and renders on it', async () => {
    const empty = await mcp.call('runtime-list');
    expect(empty.structuredContent.runtimes).toEqual([]);
    const launchers = await mcp.call('runtime-launchers');
    expect(launchers.content[0].text).toContain('fake-phone');

    const launched = await mcp.call('runtime-launch', { platform: 'fake' });
    expect(launched.isError).toBeFalsy();
    expect(launched.structuredContent).toMatchObject({ reused: false, launcherId: 'fake-phone', runtime: { runtimeId: 'launched-1', online: true } });

    const again = await mcp.call('runtime-launch', { platform: 'fake' });
    expect(again.structuredContent.reused).toBe(true);

    const rendered = await mcp.call('runtime-render', { storyId: 'button--primary', args: { label: 'From MCP' } });
    expect(rendered.isError).toBeFalsy();
    expect(rendered.structuredContent.result.status).toBe('rendered');
    const state = await mcp.call('runtime-state', { runtimeId: 'launched-1' });
    expect(state.structuredContent).toMatchObject({ storyId: 'button--primary', args: { label: 'From MCP' } });

    const broadcast = await mcp.call('runtime-render', { all: true, storyId: 'button--disabled' });
    expect(broadcast.isError).toBeFalsy();
    expect(broadcast.structuredContent.results).toEqual([
      expect.objectContaining({ runtimeId: 'launched-1', ok: true, result: expect.objectContaining({ status: 'rendered' }) }),
    ]);
    const missing = await mcp.call('runtime-state', { runtimeIds: ['launched-1', 'nobody'] });
    expect(missing.isError).toBe(true);
    expect(missing.structuredContent.results.map((r: { ok: boolean }) => r.ok)).toEqual([true, false]);
  });

  it('explains when no launcher fits', async () => {
    const result = await mcp.call('runtime-launch', { platform: 'watchos' });
    expect(result.isError).toBe(true);
    expect(result.content[0].text).toMatch(/No launcher for platform "watchos"\. Available: fake-phone \(fake\)/);
  });

  it('accepts stories a runtime re-announces after a hot reload', async () => {
    await start(deviceScript, { TOKEN_FILE, RUNTIME_ID: 'hot-1', PLATFORM: 'node', ADD_STORY_AFTER_MS: '1500' }, '[device] hot-1 ready');
    const before = await mcp.call('runtime-render', { runtimeId: 'hot-1', storyId: 'button--hot-added' });
    expect(before.isError).toBe(true);
    expect(before.content[0].text).toContain('no story "button--hot-added" bundled');
    await new Promise((r) => setTimeout(r, 2500));
    const after = await mcp.call('runtime-render', { runtimeId: 'hot-1', storyId: 'button--hot-added' });
    // The router now routes it; this fake project has no such export, so the preview says missing.
    expect(after.structuredContent.result.status).toBe('missing');
  });

  it('lets a relaunched runtime take over its state without a sync conflict', async () => {
    // Both instances render at launch, before they are connected, as an app reopening its last story does.
    const env = { TOKEN_FILE, RUNTIME_ID: 'relaunched-1', PLATFORM: 'node', RENDER_AT_START: 'button--primary' };
    const first = await start(deviceScript, env, '[device] relaunched-1 ready');
    await new Promise((r) => setTimeout(r, 1000));
    first.kill();
    const second = await start(deviceScript, { ...env, RENDER_AT_START: 'button--disabled' }, '[device] relaunched-1 ready');
    await new Promise((r) => setTimeout(r, 1500));

    const state = await mcp.call('runtime-state', { runtimeId: 'relaunched-1' });
    expect(state.structuredContent).toMatchObject({ storyId: 'button--disabled', phase: 'finished' });
    // Open-service logs "concurrent snapshot reply dropped" (device) and "beyond the log window" or
    // "gap in writer counters" (server) when the two histories collide.
    expect(logs.get(second)).not.toContain('Open-service sync');
    expect(logs.get(server)).not.toContain('Open-service sync');
  });

  it('reconnects after the dev server restarts with a new token', async () => {
    const device = await start(deviceScript, { TOKEN_FILE, RUNTIME_ID: 'survivor-1', PLATFORM: 'node' }, '[device] survivor-1 ready');
    const oldToken = JSON.parse(readFileSync(TOKEN_FILE, 'utf8')).token;
    server.kill();
    await new Promise((r) => server.once('exit', r));
    server = await startServer();
    expect(JSON.parse(readFileSync(TOKEN_FILE, 'utf8')).token).not.toBe(oldToken);
    await mcp.connect();

    const waited = await mcp.call('runtime-wait', { runtimeId: 'survivor-1', timeoutMs: 10_000 });
    expect(waited.isError).toBeFalsy();
    expect(logs.get(device)).toContain('[device] reconnected');

    const rendered = await mcp.call('runtime-render', { runtimeId: 'survivor-1', storyId: 'button--disabled' });
    expect(rendered.structuredContent?.result?.status).toBe('rendered');

    // Runtimes the old server knew but that did not come back must not stay online.
    await new Promise((r) => setTimeout(r, 6_000));
    const list = await mcp.call('runtime-list', { onlineOnly: true });
    expect(list.structuredContent.runtimes.map((r: { runtimeId: string }) => r.runtimeId).sort()).toEqual(['hot-1', 'relaunched-1', 'survivor-1']);
  }, 40_000);
});
