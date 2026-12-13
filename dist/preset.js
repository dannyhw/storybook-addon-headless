import {
  createRuntimeToolset,
  registerRouter
} from "./chunk-22I5GE7N.js";
import {
  HEARTBEAT_INTERVAL_MS
} from "./chunk-GMKVSJOA.js";
import {
  headlessBrowserLauncher
} from "./chunk-MF5WE5OC.js";
import {
  commandLauncher,
  registerLauncher
} from "./chunk-375VINYU.js";
import "./chunk-PKBMQBKP.js";

// src/preset.ts
import { fileURLToPath } from "url";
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

// src/preset.ts
var handle;
var storybookUrl;
var log = (line) => console.log(`[storybook-addon-headless] ${line}`);
var services = async (_value, options = {}) => {
  handle ?? (handle = registerRouter(experimental_registerService, { storybookUrl: () => storybookUrl, log }));
  registerToolset(createRuntimeToolset());
  for (const config of options.launchers ?? []) registerLauncher(commandLauncher(config));
  const launcher = options.web === false ? false : options.web?.launcher ?? true;
  if (launcher) registerLauncher(headlessBrowserLauncher(launcher === true ? {} : launcher));
};
var webConfig = (options) => {
  if (options.web === false) return false;
  const { launcher: _launcher, ...web } = options.web ?? {};
  return web;
};
var configScript = (options) => `<script>window.__STORYBOOK_ADDON_HEADLESS__ = ${JSON.stringify({ web: webConfig(options) }).replaceAll("<", "\\u003c")};</script>`;
var dist = (file) => fileURLToPath(new URL(`./${file}`, import.meta.url));
var previewAnnotations = async (entries = [], options = {}) => webConfig(options) === false ? entries : [...entries, dist("preview.js")];
var managerEntries = async (entries = [], options = {}) => {
  const web = webConfig(options);
  return web === false || web.manager === false ? entries : [...entries, dist("manager.js")];
};
var previewHead = async (head = "", options = {}) => `${head}
${configScript(options)}`;
var managerHead = async (head = "", options = {}) => `${head}
${configScript(options)}`;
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
  managerEntries,
  managerHead,
  previewAnnotations,
  previewHead,
  services
};
