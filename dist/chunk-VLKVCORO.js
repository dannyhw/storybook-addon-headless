// src/web-events.ts
var WEB_EVENTS = {
  /** preview → manager: the preview is up and asks whether agent control is on. */
  hello: "storybook-addon-headless/web/hello",
  /** manager → preview: turn agent control on or off. */
  control: "storybook-addon-headless/web/control",
  /** preview → manager: what the runtime is now, for the toolbar. */
  status: "storybook-addon-headless/web/status"
};

export {
  WEB_EVENTS
};
