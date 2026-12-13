// src/transport.ts
var defaultCreateSocket = ({ url, headers }) => {
  const WS = globalThis.WebSocket;
  if (!WS) throw new Error("No global WebSocket; pass createSocket.");
  return headers ? new WS(url, void 0, { headers }) : new WS(url);
};
function createReconnectingTransport(options) {
  const {
    resolve,
    createSocket = defaultCreateSocket,
    onConnect,
    onStatus,
    minDelayMs = 500,
    maxDelayMs = 1e4,
    maxBuffered = 500
  } = options;
  let handler;
  let socket;
  let open = false;
  let stopped = false;
  let connectedOnce = false;
  let attempt = 0;
  let timer;
  const buffer = [];
  const scheduleReconnect = () => {
    if (stopped || timer) return;
    const wait = Math.min(minDelayMs * 2 ** attempt, maxDelayMs);
    attempt += 1;
    timer = setTimeout(() => {
      timer = void 0;
      void connect();
    }, wait);
  };
  const connect = async () => {
    if (stopped) return;
    onStatus?.("connecting");
    let endpoint;
    try {
      const resolved = await resolve();
      endpoint = typeof resolved === "string" ? { url: resolved } : resolved;
    } catch (error) {
      onStatus?.("closed", `resolve failed: ${String(error)}`);
      scheduleReconnect();
      return;
    }
    let s;
    try {
      s = createSocket(endpoint);
    } catch (error) {
      onStatus?.("closed", `socket failed: ${String(error)}`);
      scheduleReconnect();
      return;
    }
    socket = s;
    s.onopen = () => {
      if (socket !== s) return;
      open = true;
      attempt = 0;
      const first = !connectedOnce;
      connectedOnce = true;
      onStatus?.("open", endpoint.url);
      for (const data of buffer.splice(0)) s.send(data);
      onConnect?.({ first, url: endpoint.url });
    };
    s.onmessage = ({ data }) => {
      if (socket !== s || typeof data !== "string") return;
      let event;
      try {
        event = JSON.parse(data);
      } catch {
        return;
      }
      if (event?.type === "ping") {
        s.send(JSON.stringify({ type: "pong" }));
        return;
      }
      handler?.(event);
    };
    s.onerror = () => {
    };
    s.onclose = (ev) => {
      if (socket !== s) return;
      open = false;
      socket = void 0;
      onStatus?.("closed", ev?.reason || (ev?.code ? `code ${ev.code}` : void 0));
      scheduleReconnect();
    };
  };
  void connect();
  return {
    setHandler(next) {
      handler = next;
    },
    send(event) {
      const data = JSON.stringify(event);
      if (open && socket) {
        socket.send(data);
        return;
      }
      buffer.push(data);
      if (buffer.length > maxBuffered) buffer.splice(0, buffer.length - maxBuffered);
    },
    get isOpen() {
      return open;
    },
    /** Drops the current socket and reconnects now (for example after the app resumes). */
    reconnect() {
      if (timer) {
        clearTimeout(timer);
        timer = void 0;
      }
      attempt = 0;
      const s = socket;
      socket = void 0;
      open = false;
      s?.close();
      void connect();
    },
    close() {
      stopped = true;
      if (timer) clearTimeout(timer);
      socket?.close();
      socket = void 0;
      open = false;
    }
  };
}

export {
  createReconnectingTransport
};
