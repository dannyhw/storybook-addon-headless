/**
 * Manager entry added by the preset: the "Agents" toolbar toggle that lets agents drive the preview
 * of this Storybook UI tab as a headless runtime (see web.ts). The preview asks on load (`hello`),
 * the manager answers with `control`, and the preview reports back with `status`.
 */
import React, { useEffect, useState } from 'react';

import { ToggleButton } from 'storybook/internal/components';
import { addons, types } from 'storybook/manager-api';

import { WEB_EVENTS, type WebRuntimeOptions, type WebRuntimeStatus } from './web-events.ts';

const ADDON_ID = 'storybook-addon-headless';
const ENABLED_KEY = `${ADDON_ID}/agents-enabled`;

const scope = globalThis as any;
const config: WebRuntimeOptions | false | undefined = scope.__STORYBOOK_ADDON_HEADLESS__?.web;
const managerMode = config === false ? false : (config?.manager ?? 'opt-in');

/** Whether agents may drive this tab: forced by the option, else `?headless=1`, else the toggle this session. */
const initiallyEnabled = (): boolean => {
  if (managerMode === true) return true;
  try {
    const param = new URLSearchParams(scope.location?.search ?? '').get('headless');
    if (param === '1' || param === 'true') return true;
    if (param === '0' || param === 'false') return false;
    return scope.sessionStorage?.getItem(ENABLED_KEY) === '1';
  } catch {
    return false;
  }
};

type Snapshot = { enabled: boolean; status?: WebRuntimeStatus };
let snapshot: Snapshot = { enabled: false };
const listeners = new Set<(s: Snapshot) => void>();
const update = (next: Partial<Snapshot>) => {
  snapshot = { ...snapshot, ...next };
  for (const listener of listeners) listener(snapshot);
};

const describe = ({ enabled, status }: Snapshot) => {
  if (!enabled) return 'Agents cannot drive this tab. Turn on to let agents render stories here (storybook tools runtime …).';
  if (!status || status.state === 'connecting') return 'Connecting this tab to the dev server as a headless runtime…';
  if (status.state === 'error') return `Agent control failed: ${status.error ?? 'unknown error'}`;
  if (status.state === 'paused') return `Agent control is off for runtime ${status.runtimeId}.`;
  return `Agents can drive this tab as runtime ${status.runtimeId}.`;
};

function AgentsTool({ toggle }: { toggle: () => void }) {
  const [state, setState] = useState(snapshot);
  useEffect(() => {
    listeners.add(setState);
    return () => void listeners.delete(setState);
  }, []);
  const text = describe(state);
  return (
    <ToggleButton
      key="headless-agents"
      padding="small"
      variant="ghost"
      pressed={state.enabled}
      ariaLabel={text}
      tooltip={text}
      onClick={toggle}
    >
      {state.enabled ? (state.status?.state === 'online' ? 'Agents: on' : 'Agents: …') : 'Agents: off'}
    </ToggleButton>
  );
}

if (managerMode !== false && scope.CONFIG_TYPE === 'DEVELOPMENT') {
  addons.register(ADDON_ID, () => {
    const channel = addons.getChannel();
    update({ enabled: initiallyEnabled() });

    const send = () => channel.emit(WEB_EVENTS.control, { enabled: snapshot.enabled });
    // The preview loads after the manager and again on every reload: answer each hello.
    channel.on(WEB_EVENTS.hello, send);
    channel.on(WEB_EVENTS.status, (status: WebRuntimeStatus) => update({ status }));
    send();

    const toggle = () => {
      update({ enabled: !snapshot.enabled });
      try {
        scope.sessionStorage?.setItem(ENABLED_KEY, snapshot.enabled ? '1' : '0');
      } catch {
        // storage unavailable: the choice lasts until reload
      }
      send();
    };

    addons.add(ADDON_ID, {
      title: 'Agents',
      type: types.TOOL,
      match: ({ viewMode }) => viewMode === 'story' || viewMode === 'docs',
      render: () => <AgentsTool toggle={toggle} />,
    });
  });
}
