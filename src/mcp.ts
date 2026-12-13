import type { IncomingMessage, ServerResponse } from 'node:http';
import { buffer } from 'node:stream/consumers';

import { ValibotJsonSchemaAdapter } from '@tmcp/adapter-valibot';
import { HttpTransport } from '@tmcp/transport-http';
import {
  type AnyToolsetDefinition,
  type ToolsetCtx,
  getToolset,
  invokeToolsetMethod,
  resolveToolsetDescription,
  toMcpToolName,
} from 'storybook/open-service';
import { McpServer } from 'tmcp';

/**
 * MCP endpoint of the add-on, at `/headless/mcp` on the dev server. `@storybook/addon-mcp` serves a
 * fixed list of tools at `/mcp`, so the `runtime` toolset cannot join it; this endpoint serves the
 * runtime tools plus core's docs tools, so one MCP server gives an agent the docs and the devices.
 */

export const MCP_PATH = '/headless/mcp';
const DOCS_METHODS = ['list', 'show', 'showStory'];

type GetService = (id: string, options?: unknown) => unknown;

const context = (origin: string, getService: GetService): ToolsetCtx =>
  ({ transport: 'mcp', origin, getService }) as unknown as ToolsetCtx;

function registerMethod(server: McpServer<any>, toolset: AnyToolsetDefinition, methodName: string, ctx: ToolsetCtx) {
  const method = toolset.methods[methodName];
  if (!method) return;
  const methodId = `${toolset.id}.${methodName}` as `${string}.${string}`;
  const entries = (method.input as { entries?: Record<string, unknown> }).entries;
  const hasInput = entries === undefined || Object.keys(entries).length > 0;
  server.tool(
    {
      name: toMcpToolName(methodId),
      title: method.title,
      description: resolveToolsetDescription(method.description, ctx),
      ...(hasInput ? { schema: method.input } : {}),
    } as never,
    (async (input: unknown) => {
      try {
        const outcome = await invokeToolsetMethod(toolset, methodName, input ?? {}, ctx);
        const markdown = Array.isArray(outcome.markdown) ? outcome.markdown : [outcome.markdown];
        const data = outcome.data;
        return {
          content: markdown.map((text: string) => ({ type: 'text', text })),
          ...(data && typeof data === 'object' ? { structuredContent: JSON.parse(JSON.stringify(data)) } : {}),
          ...(outcome.ok ? {} : { isError: true }),
        };
      } catch (error) {
        return { content: [{ type: 'text', text: `Error: ${error instanceof Error ? error.message : String(error)}` }], isError: true };
      }
    }) as never
  );
}

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]', '::1']);
/** Browsers send Origin; only pages served from this machine may call the tools (DNS-rebinding guard). */
const originAllowed = (origin: string | undefined) => {
  if (!origin) return true;
  try {
    return LOCAL_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
};

export function createMcpHandler(options: { origin: () => string; getService: GetService; version?: string }) {
  let transport: HttpTransport<any> | undefined;

  const initialize = () => {
    const server = new McpServer(
      {
        name: 'storybook-headless',
        version: options.version ?? '0.0.1',
        description: 'Headless Storybook: render stories on connected runtimes (browsers, React Native, NitroUI) and read component docs.',
      },
      {
        adapter: new ValibotJsonSchemaAdapter(),
        instructions: [
          'Stories render on runtimes: apps connected to this Storybook (a browser tab, a React Native app on a simulator, a NitroUI app).',
          'Use runtime-list to see them. If none is online, use runtime-launch with a platform (runtime-launchers lists what can be started), or ask the user to open the app and call runtime-wait.',
          'runtime-render shows a story (with optional args and globals) on one runtime and waits for the render; runtime-set-args and runtime-set-globals change it; runtime-state reads what it shows.',
          'Use the docs tools for story ids and component APIs.',
        ].join(' '),
        capabilities: { tools: { listChanged: false } },
      }
    );
    const ctx = context(options.origin(), options.getService);
    const runtime = getToolset('runtime' as never) as unknown as AnyToolsetDefinition;
    for (const name of Object.keys(runtime.methods)) registerMethod(server, runtime, name, ctx);
    try {
      const docs = getToolset('docs' as never) as unknown as AnyToolsetDefinition;
      for (const name of DOCS_METHODS) registerMethod(server, docs, name, ctx);
    } catch {
      // The docs toolset is not registered (for example docgen is off); serve runtime tools only.
    }
    return new HttpTransport(server, { path: null, allowedOrigins: true } as never);
  };

  return async (request: IncomingMessage, response: ServerResponse) => {
    if (!originAllowed(request.headers.origin)) {
      response.statusCode = 403;
      response.end('Forbidden origin');
      return;
    }
    // No server-initiated messages: refuse the optional GET event stream rather than hold it open.
    if (request.method === 'GET') {
      response.statusCode = 405;
      response.setHeader('Allow', 'POST, DELETE');
      response.end();
      return;
    }
    transport ??= initialize();
    const body = await buffer(request);
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value !== undefined) headers.set(key, Array.isArray(value) ? value.join(', ') : value);
    }
    const url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
    const webResponse = await transport.respond(
      new Request(url.href, { method: request.method, headers, body: body.length > 0 ? new Uint8Array(body) : undefined })
    );
    if (!webResponse) {
      response.statusCode = 404;
      response.end();
      return;
    }
    // tmcp runs the tool while the body streams, so buffer it before answering.
    const payload = Buffer.from(await webResponse.arrayBuffer());
    response.statusCode = webResponse.status;
    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() !== 'content-length') response.setHeader(key, value);
    });
    response.setHeader('Content-Length', payload.length);
    response.end(payload);
  };
}
