// src/launchers.ts
import { spawn } from "child_process";
var KEY = /* @__PURE__ */ Symbol.for("storybook-addon-headless/launchers");
var registry = globalThis[KEY] ?? (globalThis[KEY] = /* @__PURE__ */ new Map());
function registerLauncher(launcher) {
  registry.set(launcher.id, launcher);
}
function getLaunchers() {
  return [...registry.values()];
}
function describeLaunchers() {
  return getLaunchers().map(({ id, platforms, description }) => ({ id, platforms, description }));
}
var children = /* @__PURE__ */ new Set();
var stop = (child) => {
  if (child.exitCode !== null || child.signalCode !== null) return;
  try {
    if (process.platform !== "win32" && child.pid) process.kill(-child.pid, "SIGTERM");
    else child.kill();
  } catch {
    child.kill();
  }
};
var cleanupInstalled = false;
var installCleanup = () => {
  if (cleanupInstalled) return;
  cleanupInstalled = true;
  const stopAll = () => {
    for (const child of children) stop(child);
  };
  process.once("exit", stopAll);
  process.once("SIGINT", () => {
    stopAll();
    process.exit(130);
  });
  process.once("SIGTERM", () => {
    stopAll();
    process.exit(143);
  });
};
function commandLauncher(config) {
  const platforms = Array.isArray(config.platform) ? config.platform : [config.platform];
  return {
    id: config.id,
    platforms,
    description: config.description ?? `Runs \`${config.command}\``,
    launch: (ctx) => new Promise((resolve, reject) => {
      installCleanup();
      let fail;
      const failure = new Promise((_, r) => {
        fail = r;
      });
      failure.catch(() => {
      });
      const command = config.command.replaceAll("{device}", ctx.device ?? "").replaceAll("{storybookUrl}", ctx.storybookUrl ?? "");
      const child = spawn(command, {
        shell: true,
        cwd: config.cwd,
        env: { ...process.env, ...config.env, STORYBOOK_URL: ctx.storybookUrl ?? "" },
        stdio: ["ignore", "pipe", "pipe"],
        detached: process.platform !== "win32"
      });
      children.add(child);
      const tail = [];
      const collect = (d) => {
        for (const line of d.toString().split("\n")) {
          if (!line.trim()) continue;
          tail.push(line);
          if (tail.length > 40) tail.shift();
          ctx.log(line);
        }
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      ctx.signal.addEventListener("abort", () => stop(child), { once: true });
      child.on("error", (error) => {
        children.delete(child);
        reject(error);
      });
      child.on("exit", (code) => {
        children.delete(child);
        if (config.mode === "exit") {
          if (code === 0) resolve({ detail: `\`${command}\` exited 0` });
          else reject(new Error(`\`${command}\` exited ${code}:
${tail.join("\n")}`));
        } else if (code !== 0 && code !== null) {
          fail(new Error(`\`${command}\` exited ${code} before the runtime connected:
${tail.join("\n")}`));
        }
      });
      if (config.mode !== "exit") resolve({ detail: `started \`${command}\` (pid ${child.pid})`, failure });
    })
  };
}

export {
  registerLauncher,
  getLaunchers,
  describeLaunchers,
  commandLauncher
};
