import * as v from 'valibot';
import { defineToolset } from 'storybook/open-service';

import {
  type BroadcastEntry,
  MAX_RENDER_TIMEOUT_MS,
  RUNTIMES_SERVICE_ID,
  type RenderResult,
  type RuntimeInfo,
  type RuntimeState,
  type RuntimesServiceDef,
} from './definitions.ts';
import { HeadlessRoutingError } from './router.ts';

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

const describeGlobals = (runtime: string, r: { globals: Record<string, unknown> }) =>
  `Globals on \`${runtime}\`: \`${JSON.stringify(r.globals)}\``;

const describeState = (runtime: string, r: RuntimeState) =>
  `\`${runtime}\` shows \`${r.storyId ?? 'nothing'}\` (phase ${r.phase ?? 'none'}), args \`${JSON.stringify(r.args)}\`${r.error ? `, error: ${r.error}` : ''}.`;

/** Fields that send a call to several runtimes instead of one. */
const targets = {
  all: v.optional(v.pipe(v.boolean(), v.description('Run on every online runtime (narrow it with `platform`).'))),
  runtimeIds: v.optional(
    v.pipe(
      v.union([v.array(v.string()), v.string()]),
      v.description('Run on these runtimes, from `runtime list`: a list, or ids separated by commas.')
    )
  ),
  platform: v.optional(v.pipe(v.string(), v.description('Run on every online runtime on this platform, e.g. `ios` or `android`.'))),
};

/** The router's broadcast targets, or undefined for a single-runtime call. */
const broadcastTargets = (input: { runtimeId?: string; all?: boolean; runtimeIds?: string | string[]; platform?: string }) => {
  const ids = typeof input.runtimeIds === 'string' ? input.runtimeIds.split(',') : input.runtimeIds;
  const runtimeIds = ids?.map((id) => String(id).trim()).filter(Boolean);
  const many = Boolean(input.all) || Boolean(runtimeIds?.length) || input.platform !== undefined;
  if (!many) return undefined;
  if (input.runtimeId) {
    throw new HeadlessRoutingError('Pass either runtimeId (one runtime) or all, runtimeIds or platform (several), not both.');
  }
  if (runtimeIds?.length && input.platform !== undefined) {
    throw new HeadlessRoutingError('Pass either runtimeIds or platform, not both: platform already picks every online runtime on it.');
  }
  return runtimeIds?.length ? { runtimeIds } : { platform: input.platform };
};

const broadcastOutcome = <T>(
  { results }: { results: BroadcastEntry[] },
  describe: (runtime: string, result: T) => string
) => {
  const failed = results.filter((r) => !r.ok).length;
  const lines = results.map((r) => (r.error ? `- \`${r.runtimeId}\`: failed. ${r.error}` : `- ${describe(r.runtimeId, r.result as T)}`));
  return {
    ok: failed === 0,
    data: { results },
    markdown: [`${results.length} runtime${results.length === 1 ? '' : 's'}${failed ? `, ${failed} failed` : ''}:`, ...lines].join('\n'),
  };
};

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
      launchers: {
        title: 'List launchers',
        description: 'Lists the launchers this Storybook can use to start a runtime from nothing (boot a simulator, build and open the app).',
        input: v.strictObject({}),
        handler: async (_input, ctx) => {
          const launchers = await router(ctx).commands.launchers({});
          return {
            ok: true,
            data: { launchers },
            markdown:
              launchers.length === 0
                ? 'No launcher is configured. Start the app yourself, then use `runtime wait`.'
                : launchers.map((l) => `- \`${l.id}\` (${l.platforms.join(', ')}): ${l.description}`).join('\n'),
          };
        },
      },
      launch: {
        title: 'Launch a runtime',
        description:
          'Starts a runtime on a platform with a launcher and waits until it is connected and ready to render. Reuses an online runtime on that platform unless `fresh` is true. Can take minutes when the app has to be built.',
        input: v.strictObject({
          platform: v.pipe(v.string(), v.description('Platform to start, e.g. `ios`, `android`, `web`.')),
          launcherId: v.optional(v.string()),
          device: v.optional(v.pipe(v.string(), v.description('Launcher-specific device: simulator UDID, emulator serial or AVD name.'))),
          fresh: v.optional(v.boolean()),
          timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))),
        }),
        handler: async (input, ctx) => {
          const { runtime, launcherId, reused, detail } = await router(ctx).commands.launch(input);
          return {
            ok: true,
            data: { runtime, launcherId, reused, detail },
            markdown: reused
              ? `Reused \`${runtime.runtimeId}\` (${runtime.name}), already online.`
              : `Launched with \`${launcherId}\`: \`${runtime.runtimeId}\` (${runtime.name}) is connected.${detail ? ` ${detail}.` : ''}`,
          };
        },
      },
      wait: {
        title: 'Wait for a runtime',
        description: 'Waits until a runtime (by id or platform, or any) is online, e.g. after the user opened the app.',
        input: v.strictObject({ runtimeId: v.optional(v.string()), platform: v.optional(v.string()), timeoutMs: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1))) }),
        handler: async (input, ctx) => {
          const runtime = await router(ctx).commands.wait(input);
          return { ok: true, data: { runtime }, markdown: `\`${runtime.runtimeId}\` (${runtime.name}) is online.` };
        },
      },
      render: {
        title: 'Render a story on a runtime',
        description:
          'Shows a story on one runtime, or on several at once with `all`, `runtimeIds` or `platform`, optionally with args and globals, and waits until it has rendered. Returns the status and timing per runtime.',
        input: v.strictObject({ storyId: v.string(), runtimeId, ...targets, args: v.optional(json), globals: v.optional(json), remount: v.optional(v.boolean()), timeoutMs }),
        handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
          const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
          if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: 'render', ...broadcast, input }), describeRender);
          const { runtimeId: routed, result } = await router(ctx).commands.render({ runtimeId: id, ...input });
          return { ok: result.status === 'rendered', data: { runtimeId: routed, result }, markdown: describeRender(routed, result) };
        },
      },
      setArgs: {
        title: 'Set args on a runtime',
        description:
          'Updates args of the story a runtime shows (or storyId) and waits for the re-render. Use `all`, `runtimeIds` or `platform` to update several runtimes at once.',
        input: v.strictObject({ args: json, storyId: v.optional(v.string()), runtimeId, ...targets, timeoutMs }),
        handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
          const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
          if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: 'setArgs', ...broadcast, input }), describeRender);
          const { runtimeId: routed, result } = await router(ctx).commands.setArgs({ runtimeId: id, ...input });
          return { ok: result.status === 'rendered', data: { runtimeId: routed, result }, markdown: describeRender(routed, result) };
        },
      },
      setGlobals: {
        title: 'Set globals on a runtime',
        description: 'Updates globals (theme, locale, ...) on one runtime, or on several at once with `all`, `runtimeIds` or `platform`.',
        input: v.strictObject({ globals: json, runtimeId, ...targets }),
        handler: async ({ runtimeId: id, all, runtimeIds, platform, ...input }, ctx) => {
          const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
          if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: 'setGlobals', ...broadcast, input }), describeGlobals);
          const { runtimeId: routed, result } = await router(ctx).commands.setGlobals({ runtimeId: id, ...input });
          return { ok: true, data: { runtimeId: routed, ...result }, markdown: describeGlobals(routed, result) };
        },
      },
      state: {
        title: 'Get runtime state',
        description: 'What one runtime currently shows: story, args, globals and render phase. Use `all`, `runtimeIds` or `platform` to read several.',
        input: v.strictObject({ runtimeId, ...targets }),
        handler: async ({ runtimeId: id, all, runtimeIds, platform }, ctx) => {
          const broadcast = broadcastTargets({ runtimeId: id, all, runtimeIds, platform });
          if (broadcast) return broadcastOutcome(await router(ctx).commands.broadcast({ action: 'state', ...broadcast }), describeState);
          const { runtimeId: routed, result } = await router(ctx).commands.state({ runtimeId: id });
          return { ok: true, data: { runtimeId: routed, ...result }, markdown: describeState(routed, result) };
        },
      },
    },
  });
