/**
 * A stand-in for `storybook dev` in its own process: the real server channel, the add-on's real
 * preset hooks (services + experimental_devServer, so the MCP endpoint and launchers are real), and
 * a minimal `app.use` router. Writes { port, token } to TOKEN_FILE, as a dev server's instance
 * record would. env: PORT (0 = any), TOKEN_FILE, LAUNCHERS (JSON array of command launchers)
 */
import { randomUUID } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { type IncomingMessage, type ServerResponse, createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import { getServerChannel } from 'storybook/internal/core-server';

import { experimental_devServer, services } from '../../src/preset.ts';

const { PORT = '0', TOKEN_FILE, LAUNCHERS = '[]' } = process.env;
const token = randomUUID();

type Handler = (req: IncomingMessage, res: ServerResponse) => void;
const routes: Array<[string, Handler]> = [];
const app = { use: (path: string, handler: Handler) => routes.push([path, handler]) };

const server = createServer((req, res) => {
  const route = routes.find(([path]) => req.url?.startsWith(path));
  if (route) return route[1](req, res);
  res.statusCode = 404;
  res.end();
});
await new Promise<void>((r) => server.listen(Number(PORT), '127.0.0.1', r));
const port = (server.address() as AddressInfo).port;

getServerChannel(server, { token } as any);
await services(undefined, { launchers: JSON.parse(LAUNCHERS) });
await experimental_devServer(app as any, { port });

if (TOKEN_FILE) writeFileSync(TOKEN_FILE, JSON.stringify({ port, token }));
console.log(`[server] ready ${port}`);
