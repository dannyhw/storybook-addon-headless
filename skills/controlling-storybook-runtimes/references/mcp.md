# MCP endpoint reference

The add-on serves an MCP server (streamable HTTP, JSON responses) on the dev server:

```
POST http://localhost:<storybook port>/headless/mcp
```

It is on by default; a project turns it off with the add-on option `mcp: false`. It only accepts requests with no `Origin` or a local one (`localhost`, `127.0.0.1`), and only `POST`.

## Tools

The MCP tools are the CLI tools with `toolset-tool` names and the same arguments (camelCase JSON keys):

| MCP tool | CLI equivalent | arguments |
| -------- | -------------- | --------- |
| `runtime-list` | `runtime list` | `onlineOnly?` |
| `runtime-launchers` | `runtime launchers` | none |
| `runtime-launch` | `runtime launch` | `platform`, `launcherId?`, `device?`, `fresh?`, `timeoutMs?` |
| `runtime-wait` | `runtime wait` | `runtimeId?`, `platform?`, `timeoutMs?` |
| `runtime-render` | `runtime render` | `storyId`, `runtimeId?` or `all?`/`platform?`/`runtimeIds?`, `args?`, `globals?`, `remount?`, `timeoutMs?` |
| `runtime-set-args` | `runtime set-args` | `args`, `storyId?`, `runtimeId?` or `all?`/`platform?`/`runtimeIds?`, `timeoutMs?` |
| `runtime-set-globals` | `runtime set-globals` | `globals`, `runtimeId?` or `all?`/`platform?`/`runtimeIds?` |
| `runtime-state` | `runtime state` | `runtimeId?` or `all?`/`platform?`/`runtimeIds?` |
| `docs-list` | `docs list` | |
| `docs-show` | `docs show` | |
| `docs-show-story` | `docs show-story` | |

Results carry markdown text content plus `structuredContent` with the same data as the CLI's `--json`. A failed call (`ok: false`, or a routing error) is returned with `isError: true` and the error message as text. A broadcast (`all`, `platform` or `runtimeIds`, see cli.md) is `isError` when any runtime failed; `structuredContent.results` holds every runtime's entry, so check them one by one. `runtimeIds` takes a JSON array.

## Registering it with an MCP client

Most clients take an HTTP server URL, for example:

```json
{ "mcpServers": { "storybook-headless": { "type": "http", "url": "http://localhost:6006/headless/mcp" } } }
```

The server only exists while `storybook dev` runs, and the port can change between runs.

## Raw HTTP (when no MCP client is available)

```sh
URL=http://localhost:6006/headless/mcp

# 1. initialize, and keep the mcp-session-id response header
SESSION=$(curl -si "$URL" \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"cli","version":"0"}}}' \
  | awk -F': ' 'tolower($1)=="mcp-session-id" {print $2}' | tr -d '\r')

# 2. call a tool with that session id
curl -s "$URL" \
  -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' \
  -H "mcp-session-id: $SESSION" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"runtime-render","arguments":{"storyId":"example-button--primary"}}}'
```

`tools/list` returns the full JSON Schema of every tool's arguments.
