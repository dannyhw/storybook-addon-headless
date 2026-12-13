import {
  createRuntimeToolset
} from "./chunk-75FQWU5E.js";
import {
  DEFAULT_LAUNCH_TIMEOUT_MS,
  HEARTBEAT_INTERVAL_MS,
  OFFLINE_AFTER_MS,
  makeRuntimeServiceDef,
  runtimesServiceDef
} from "./chunk-WJGMM3JL.js";
import {
  commandLauncher,
  describeLaunchers,
  getLaunchers,
  registerLauncher
} from "./chunk-YHIPOZ74.js";
import {
  __publicField
} from "./chunk-PKBMQBKP.js";

// src/preset.ts
import { experimental_registerService, getService, registerToolset } from "storybook/internal/core-server";

// src/mcp.ts
import { buffer } from "stream/consumers";
import { ValibotJsonSchemaAdapter } from "@tmcp/adapter-valibot";
import { HttpTransport } from "@tmcp/transport-http";
import {
  getToolset,
  invokeToolsetMethod,
  resolveToolsetDescription,
  toMcpToolName
} from "storybook/open-service";
import { McpServer } from "tmcp";
var MCP_PATH = "/headless/mcp";
var DOCS_METHODS = ["list", "show", "showStory"];
var context = (origin, getService2) => ({ transport: "mcp", origin, getService: getService2 });
function registerMethod(server, toolset, methodName, ctx) {
  const method = toolset.methods[methodName];
  if (!method) return;
  const methodId = `${toolset.id}.${methodName}`;
  const entries = method.input.entries;
  const hasInput = entries === void 0 || Object.keys(entries).length > 0;
  server.tool(
    {
      name: toMcpToolName(methodId),
      title: method.title,
      description: resolveToolsetDescription(method.description, ctx),
      ...hasInput ? { schema: method.input } : {}
    },
    (async (input) => {
      try {
        const outcome = await invokeToolsetMethod(toolset, methodName, input ?? {}, ctx);
        const markdown = Array.isArray(outcome.markdown) ? outcome.markdown : [outcome.markdown];
        const data = outcome.data;
        return {
          content: markdown.map((text) => ({ type: "text", text })),
          ...data && typeof data === "object" ? { structuredContent: JSON.parse(JSON.stringify(data)) } : {},
          ...outcome.ok ? {} : { isError: true }
        };
      } catch (error) {
        return { content: [{ type: "text", text: `Error: ${error instanceof Error ? error.message : String(error)}` }], isError: true };
      }
    })
  );
}
var LOCAL_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);
var originAllowed = (origin) => {
  if (!origin) return true;
  try {
    return LOCAL_HOSTS.has(new URL(origin).hostname);
  } catch {
    return false;
  }
};
function createMcpHandler(options) {
  let transport;
  const initialize = () => {
    const server = new McpServer(
      {
        name: "storybook-headless",
        version: options.version ?? "0.0.1",
        description: "Headless Storybook: render stories on connected runtimes (browsers, React Native, NitroUI) and read component docs."
      },
      {
        adapter: new ValibotJsonSchemaAdapter(),
        instructions: [
          "Stories render on runtimes: apps connected to this Storybook (a browser tab, a React Native app on a simulator, a NitroUI app).",
          "Use runtime-list to see them. If none is online, use runtime-launch with a platform (runtime-launchers lists what can be started), or ask the user to open the app and call runtime-wait.",
          "runtime-render shows a story (with optional args and globals) on one runtime and waits for the render; runtime-set-args and runtime-set-globals change it; runtime-state reads what it shows.",
          "Use the docs tools for story ids and component APIs."
        ].join(" "),
        capabilities: { tools: { listChanged: false } }
      }
    );
    const ctx = context(options.origin(), options.getService);
    const runtime = getToolset("runtime");
    for (const name of Object.keys(runtime.methods)) registerMethod(server, runtime, name, ctx);
    try {
      const docs = getToolset("docs");
      for (const name of DOCS_METHODS) registerMethod(server, docs, name, ctx);
    } catch {
    }
    return new HttpTransport(server, { path: null, allowedOrigins: true });
  };
  return async (request, response) => {
    if (!originAllowed(request.headers.origin)) {
      response.statusCode = 403;
      response.end("Forbidden origin");
      return;
    }
    if (request.method === "GET") {
      response.statusCode = 405;
      response.setHeader("Allow", "POST, DELETE");
      response.end();
      return;
    }
    transport ?? (transport = initialize());
    const body = await buffer(request);
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers)) {
      if (value !== void 0) headers.set(key, Array.isArray(value) ? value.join(", ") : value);
    }
    const url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
    const webResponse = await transport.respond(
      new Request(url.href, { method: request.method, headers, body: body.length > 0 ? new Uint8Array(body) : void 0 })
    );
    if (!webResponse) {
      response.statusCode = 404;
      response.end();
      return;
    }
    const payload = Buffer.from(await webResponse.arrayBuffer());
    response.statusCode = webResponse.status;
    webResponse.headers.forEach((value, key) => {
      if (key.toLowerCase() !== "content-length") response.setHeader(key, value);
    });
    response.setHeader("Content-Length", payload.length);
    response.end(payload);
  };
}

// src/router.ts
var HeadlessRoutingError = class extends Error {
  constructor(message) {
    super(message);
    /** Read by Storybook's MCP/CLI adapters: the message speaks to the agent and names its recovery. */
    __publicField(this, "agentFacing", true);
    this.name = "HeadlessRoutingError";
  }
};
var sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
function registerRouter(registerService, { now = () => Date.now(), storybookUrl: storybookUrl2 = () => void 0, log: log2 = () => {
} } = {}) {
  const lastSeen = /* @__PURE__ */ new Map();
  const mirrors = /* @__PURE__ */ new Map();
  let router;
  const mirror = (runtimeId) => {
    let m = mirrors.get(runtimeId);
    if (!m) {
      m = registerService(makeRuntimeServiceDef(runtimeId));
      mirrors.set(runtimeId, m);
    }
    return m;
  };
  const list = () => router.queries.runtimes.get();
  const pick = (runtimeId) => {
    const online = list().filter((r) => r.online);
    if (runtimeId) {
      const found = list().find((r) => r.runtimeId === runtimeId);
      if (!found) {
        throw new HeadlessRoutingError(
          `No runtime "${runtimeId}" has connected to this Storybook. Connected: ${online.map((r) => r.runtimeId).join(", ") || "none"}. Start the app with Storybook enabled, then list runtimes again.`
        );
      }
      if (!found.online) {
        throw new HeadlessRoutingError(
          `Runtime "${runtimeId}" (${found.platform}) is offline: it has not been heard from for ${OFFLINE_AFTER_MS / 1e3}s. Relaunch or reload the app, then try again.`
        );
      }
      return found;
    }
    if (online.length === 1) return online[0];
    throw new HeadlessRoutingError(
      online.length === 0 ? "No runtime is connected to this Storybook. Start the app with Storybook enabled, then try again." : `Several runtimes are connected (${online.map((r) => r.runtimeId).join(", ")}); pass runtimeId to choose one.`
    );
  };
  const waitFor = async (match, timeoutMs, what) => {
    const deadline = now() + timeoutMs;
    for (; ; ) {
      const found = list().find((r) => r.online && match(r));
      if (found) return found;
      if (now() > deadline) {
        const online = list().filter((r) => r.online).map((r) => r.runtimeId);
        throw new HeadlessRoutingError(
          `Timed out after ${Math.round(timeoutMs / 1e3)}s waiting for ${what}. Online now: ${online.join(", ") || "none"}. Check that the app has Storybook open-services enabled and can reach this Storybook.`
        );
      }
      await sleep(200);
    }
  };
  const checkStory = (runtime, storyId) => {
    if (storyId && runtime.stories && !runtime.stories.includes(storyId)) {
      throw new HeadlessRoutingError(
        `Runtime "${runtime.runtimeId}" has no story "${storyId}" bundled. It has ${runtime.stories.length} stories, for example: ${runtime.stories.slice(0, 5).join(", ")}.`
      );
    }
  };
  router = registerService(runtimesServiceDef, {
    commands: {
      announce: {
        handler: async (input, ctx) => {
          lastSeen.set(input.runtimeId, now());
          mirror(input.runtimeId);
          ctx.self.setState((state) => {
            state.runtimes[input.runtimeId] = {
              runtimeId: input.runtimeId,
              platform: input.platform,
              name: input.name ?? `${input.platform} (${input.runtimeId})`,
              capabilities: input.capabilities,
              stories: input.stories ?? null,
              online: true,
              connectedAt: now()
            };
          });
          return { runtimeId: input.runtimeId };
        }
      },
      heartbeat: {
        handler: async (input, ctx) => {
          const known = Boolean(ctx.self.state.runtimes[input.runtimeId]);
          if (!known) return { known: false };
          lastSeen.set(input.runtimeId, now());
          if (!ctx.self.state.runtimes[input.runtimeId].online) {
            ctx.self.setState((state) => {
              state.runtimes[input.runtimeId].online = true;
            });
          }
          return { known: true };
        }
      },
      list: {
        handler: async (input) => list().filter((r) => !input.onlineOnly || r.online)
      },
      render: {
        handler: async ({ runtimeId, ...input }) => {
          const runtime = pick(runtimeId);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.render(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      setArgs: {
        handler: async ({ runtimeId, ...input }) => {
          const runtime = pick(runtimeId);
          checkStory(runtime, input.storyId);
          const result = await mirror(runtime.runtimeId).commands.setArgs(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      setGlobals: {
        handler: async ({ runtimeId, ...input }) => {
          const runtime = pick(runtimeId);
          const result = await mirror(runtime.runtimeId).commands.setGlobals(input);
          return { runtimeId: runtime.runtimeId, result };
        }
      },
      state: {
        handler: async ({ runtimeId }) => {
          const runtime = pick(runtimeId);
          return { runtimeId: runtime.runtimeId, result: mirror(runtime.runtimeId).queries.state.get() };
        }
      },
      wait: {
        handler: async (input) => waitFor(
          (r) => (!input.runtimeId || r.runtimeId === input.runtimeId) && (!input.platform || r.platform === input.platform),
          input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS,
          input.runtimeId ? `runtime "${input.runtimeId}"` : input.platform ? `a ${input.platform} runtime` : "any runtime"
        )
      },
      launchers: {
        handler: async () => describeLaunchers()
      },
      launch: {
        handler: async (input) => {
          const timeoutMs = input.timeoutMs ?? DEFAULT_LAUNCH_TIMEOUT_MS;
          if (!input.fresh) {
            const reusable = list().find((r) => r.online && r.platform === input.platform);
            if (reusable) return { runtime: reusable, launcherId: null, reused: true };
          }
          const launchers = getLaunchers();
          const launcher = input.launcherId ? launchers.find((l) => l.id === input.launcherId) : launchers.find((l) => l.platforms.includes(input.platform));
          if (!launcher) {
            throw new HeadlessRoutingError(
              launchers.length === 0 ? `No launcher is configured, so a ${input.platform} runtime cannot be started from here. Start the app yourself and call wait, or add a launcher to the storybook-addon-headless options.` : `No launcher ${input.launcherId ? `"${input.launcherId}"` : `for platform "${input.platform}"`}. Available: ${launchers.map((l) => `${l.id} (${l.platforms.join("/")})`).join(", ")}.`
            );
          }
          const startedAt = now();
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), timeoutMs);
          try {
            log2(`launching ${input.platform} with ${launcher.id}`);
            const outcome = await launcher.launch({
              platform: input.platform,
              device: input.device,
              storybookUrl: storybookUrl2(),
              signal: controller.signal,
              log: (line) => log2(`[${launcher.id}] ${line}`)
            }) ?? {};
            const remaining = Math.max(1, timeoutMs - (now() - startedAt));
            const connected = waitFor(
              (r) => outcome.runtimeId ? r.runtimeId === outcome.runtimeId : r.platform === input.platform && r.connectedAt >= startedAt,
              remaining,
              outcome.runtimeId ? `runtime "${outcome.runtimeId}" to connect` : `a ${input.platform} runtime to connect`
            );
            const runtime = await (outcome.failure ? Promise.race([connected, outcome.failure]) : connected);
            return { runtime, launcherId: launcher.id, reused: false, ...outcome.detail ? { detail: outcome.detail } : {} };
          } finally {
            clearTimeout(timer);
          }
        }
      },
      _markOffline: {
        handler: async (input, ctx) => {
          ctx.self.setState((state) => {
            for (const id of input.runtimeIds) {
              if (state.runtimes[id]) state.runtimes[id].online = false;
            }
          });
        }
      }
    }
  });
  const sweep = () => {
    const stale = list().filter((r) => r.online && now() - (lastSeen.get(r.runtimeId) ?? 0) > OFFLINE_AFTER_MS);
    if (stale.length === 0) return Promise.resolve();
    return router.commands._markOffline({ runtimeIds: stale.map((r) => r.runtimeId) });
  };
  return { router, mirror, sweep, lastSeen };
}

// src/preset.ts
var handle;
var storybookUrl;
var log = (line) => console.log(`[storybook-addon-headless] ${line}`);
var services = async (_value, options = {}) => {
  handle ?? (handle = registerRouter(experimental_registerService, { storybookUrl: () => storybookUrl, log }));
  registerToolset(createRuntimeToolset());
  for (const config of options.launchers ?? []) registerLauncher(commandLauncher(config));
};
var experimental_devServer = async (app, options = {}) => {
  if (options.port) storybookUrl = `${options.https ? "https" : "http"}://localhost:${options.port}`;
  const timer = setInterval(() => void handle?.sweep(), HEARTBEAT_INTERVAL_MS);
  timer.unref?.();
  if (options.mcp !== false && app?.use) {
    const mcp = createMcpHandler({
      origin: () => storybookUrl ?? "http://localhost:6006",
      getService
    });
    app.use(MCP_PATH, (req, res) => {
      mcp(req, res).catch((error) => {
        log(`MCP request failed: ${String(error)}`);
        if (!res.headersSent) res.statusCode = 500;
        res.end();
      });
    });
    log(`MCP endpoint at ${storybookUrl ?? ""}${MCP_PATH}`);
  }
  return app;
};
export {
  experimental_devServer,
  services
};
