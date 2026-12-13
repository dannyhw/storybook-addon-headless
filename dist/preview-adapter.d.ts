import { RuntimeHandlers, StateReport } from './client.js';
import './definitions-DEMbMX2N.js';
import 'storybook/open-service';
import 'valibot';

/**
 * Handlers for any runtime that runs Storybook's `PreviewWithSelection` (web, React Native,
 * NitroUI). They drive the preview with the events it already understands and resolve when it
 * reports the render.
 *
 * By default the requests are emitted on `channel`. A runtime whose channel also reaches the dev
 * server can pass `actions` that call its preview directly instead (`preview.onSetCurrentStory` and
 * friends), so manager-only events do not travel to the server.
 */
type ChannelLike = {
    on: (event: string, listener: (...args: any[]) => void) => void;
    off: (event: string, listener: (...args: any[]) => void) => void;
    emit: (event: string, ...args: any[]) => void;
};
type PreviewActions = {
    selectStory: (storyId: string) => void;
    updateArgs: (storyId: string, args: Record<string, unknown>) => void;
    updateGlobals: (globals: Record<string, unknown>) => void;
    remount: (storyId: string) => void;
};
type PreviewHandlerOptions = {
    channel: ChannelLike;
    actions?: Partial<PreviewActions>;
    /** Story shown before the first request, if the runtime already rendered one. */
    initialStoryId?: string | null;
};
declare function createPreviewHandlers({ channel, actions, initialStoryId }: PreviewHandlerOptions): {
    handlers: Required<RuntimeHandlers>;
    observe: (report: (state: StateReport) => void) => () => void;
    dispose: () => void;
};

export { type PreviewActions, type PreviewHandlerOptions, createPreviewHandlers };
