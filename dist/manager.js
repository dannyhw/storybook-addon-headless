import {
  WEB_EVENTS
} from "./chunk-VLKVCORO.js";
import "./chunk-PKBMQBKP.js";

// src/manager.tsx
import { useEffect, useState } from "react";
import { ToggleButton } from "storybook/internal/components";
import { addons, types } from "storybook/manager-api";
import { jsx } from "react/jsx-runtime";
var ADDON_ID = "storybook-addon-headless";
var ENABLED_KEY = `${ADDON_ID}/agents-enabled`;
var scope = globalThis;
var config = scope.__STORYBOOK_ADDON_HEADLESS__?.web;
var managerMode = config === false ? false : config?.manager ?? "opt-in";
var initiallyEnabled = () => {
  if (managerMode === true) return true;
  try {
    const param = new URLSearchParams(scope.location?.search ?? "").get("headless");
    if (param === "1" || param === "true") return true;
    if (param === "0" || param === "false") return false;
    return scope.sessionStorage?.getItem(ENABLED_KEY) === "1";
  } catch {
    return false;
  }
};
var snapshot = { enabled: false };
var listeners = /* @__PURE__ */ new Set();
var update = (next) => {
  snapshot = { ...snapshot, ...next };
  for (const listener of listeners) listener(snapshot);
};
var describe = ({ enabled, status }) => {
  if (!enabled) return "Agents cannot drive this tab. Turn on to let agents render stories here (storybook tools runtime \u2026).";
  if (!status || status.state === "connecting") return "Connecting this tab to the dev server as a headless runtime\u2026";
  if (status.state === "error") return `Agent control failed: ${status.error ?? "unknown error"}`;
  if (status.state === "paused") return `Agent control is off for runtime ${status.runtimeId}.`;
  return `Agents can drive this tab as runtime ${status.runtimeId}.`;
};
function AgentsTool({ toggle }) {
  const [state, setState] = useState(snapshot);
  useEffect(() => {
    listeners.add(setState);
    return () => void listeners.delete(setState);
  }, []);
  const text = describe(state);
  return /* @__PURE__ */ jsx(
    ToggleButton,
    {
      padding: "small",
      variant: "ghost",
      pressed: state.enabled,
      ariaLabel: text,
      tooltip: text,
      onClick: toggle,
      children: state.enabled ? state.status?.state === "online" ? "Agents: on" : "Agents: \u2026" : "Agents: off"
    },
    "headless-agents"
  );
}
if (managerMode !== false && scope.CONFIG_TYPE === "DEVELOPMENT") {
  addons.register(ADDON_ID, () => {
    const channel = addons.getChannel();
    update({ enabled: initiallyEnabled() });
    const send = () => channel.emit(WEB_EVENTS.control, { enabled: snapshot.enabled });
    channel.on(WEB_EVENTS.hello, send);
    channel.on(WEB_EVENTS.status, (status) => update({ status }));
    send();
    const toggle = () => {
      update({ enabled: !snapshot.enabled });
      try {
        scope.sessionStorage?.setItem(ENABLED_KEY, snapshot.enabled ? "1" : "0");
      } catch {
      }
      send();
    };
    addons.add(ADDON_ID, {
      title: "Agents",
      type: types.TOOL,
      match: ({ viewMode }) => viewMode === "story" || viewMode === "docs",
      render: () => /* @__PURE__ */ jsx(AgentsTool, { toggle })
    });
  });
}
