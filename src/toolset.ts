import * as v from 'valibot';
import { defineToolset } from 'storybook/open-service';

import {
  MAX_RENDER_TIMEOUT_MS,
  RUNTIMES_SERVICE_ID,
  type RenderResult,
  type RuntimeInfo,
  type RuntimesServiceDef,
} from './definitions.ts';

const json = v.record(v.string(), v.unknown());
const runtimeId = v.optional(
  v.pipe(v.string(), v.description('Which runtime, from `runtime list`. Optional when exactly one is online.'))
);
const timeoutMs = v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(MAX_RENDER_TIMEOUT_MS)));

const router = (ctx: { getService: (id: string) => unknown }) =>
  ctx.getService(RUNTIMES_SERVICE_ID) as import('storybook/open-service').ServiceInstanceOf<RuntimesServiceDef>;

const describeRuntime = (r: RuntimeInfo) =>
  `- \`${r.runtimeId}\`: ${r.name}, ${r.platform}, ${r.online ? 'online' : 'offline'}; can ${r.capabilities.join(', ') || 'nothing'}${r.stories ? `; ${r.stories.length} stories` : ''}`;

const describeRender = (runtime: string, r: RenderResult) =>
  [`\`${r.storyId}\` on \`${runtime}\`: **${r.status}** in ${r.durationMs} ms.`, r.error ? `Error: ${r.error}` : '']
    .filter(Boolean)
    .join('\n');

export const createRuntimeToolset = () =>
  defineToolset({
    id: 'runtime',
    description:
      'Drive headless Storybook runtimes (browser tabs, React Native apps, NitroUI apps) connected to this Storybook: list them, render stories on one, change args and globals.',
    methods: {
      list: {
        title: 'List runtimes',
        description: 'Lists the runtimes connected to this Storybook, with what each can do.',
        input: v.strictObject({ onlineOnly: v.optional(v.boolean()) }),
        handler: async (input, ctx) => {
          const runtimes = await router(ctx).commands.list({ onlineOnly: input.onlineOnly });
          return {
            ok: true,
            data: { runtimes },
            markdown:
              runtimes.length === 0
                ? 'No runtime is connected. Start an app with Storybook open-services enabled.'
                : runtimes.map(describeRuntime).join('\n'),
          };
        },
      },
      render: {
        title: 'Render a story on a runtime',
        description:
          'Shows a story on one runtime, optionally with args and globals, and waits until it has rendered. Returns the status and timing.',
        input: v.strictObject({ storyId: v.string(), runtimeId, args: v.optional(json), globals: v.optional(json), remount: v.optional(v.boolean()), timeoutMs }),
        handler: async (input, ctx) => {
          const { runtimeId: id, result } = await router(ctx).commands.render(input);
          return { ok: result.status === 'rendered', data: { runtimeId: id, result }, markdown: describeRender(id, result) };
        },
      },
      setArgs: {
        title: 'Set args on a runtime',
        description: 'Updates args of the story a runtime shows (or storyId) and waits for the re-render.',
        input: v.strictObject({ args: json, storyId: v.optional(v.string()), runtimeId, timeoutMs }),
        handler: async (input, ctx) => {
          const { runtimeId: id, result } = await router(ctx).commands.setArgs(input);
          return { ok: result.status === 'rendered', data: { runtimeId: id, result }, markdown: describeRender(id, result) };
        },
      },
      setGlobals: {
        title: 'Set globals on a runtime',
        description: 'Updates globals (theme, locale, ...) on one runtime.',
        input: v.strictObject({ globals: json, runtimeId }),
        handler: async (input, ctx) => {
          const { runtimeId: id, result } = await router(ctx).commands.setGlobals(input);
          return { ok: true, data: { runtimeId: id, ...result }, markdown: `Globals on \`${id}\`: \`${JSON.stringify(result.globals)}\`` };
        },
      },
      state: {
        title: 'Get runtime state',
        description: 'What one runtime currently shows: story, args, globals and render phase.',
        input: v.strictObject({ runtimeId }),
        handler: async (input, ctx) => {
          const { runtimeId: id, result } = await router(ctx).commands.state(input);
          return {
            ok: true,
            data: { runtimeId: id, ...result },
            markdown: `\`${id}\` shows \`${result.storyId ?? 'nothing'}\` (phase ${result.phase ?? 'none'}), args \`${JSON.stringify(result.args)}\`${result.error ? `, error: ${result.error}` : ''}.`,
          };
        },
      },
    },
  });
