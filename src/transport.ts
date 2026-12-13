/**
 * A channel transport that keeps a runtime connected to the dev server across socket drops and
 * dev server restarts.
 *
 * The services a runtime registers stay bound to one Channel for the life of the app, so instead of
 * a new channel per connection this transport swaps the socket underneath. Every attempt calls
 * `resolve()` again, because a restarted `storybook dev` has a new token (and maybe a new port).
 * After a reconnect, `onConnect` runs (connectRuntime's `announceNow`), so a restarted server learns
 * about the runtime at once instead of on the next heartbeat.
 */

export type SocketLike = {
  onopen: ((ev?: unknown) => void) | null;
  onmessage: ((ev: { data: unknown }) => void) | null;
  onclose: ((ev?: { code?: number; reason?: string }) => void) | null;
  onerror: ((ev?: unknown) => void) | null;
  send(data: string): void;
  close(): void;
};

export type ResolvedEndpoint = { url: string; headers?: Record<string, string> };

export type ReconnectingTransportOptions = {
  /** Where to connect now. Called before every attempt; throw (or reject) to retry later. */
  resolve: () => Promise<string | ResolvedEndpoint> | string | ResolvedEndpoint;
  /** Opens a socket. Defaults to the global WebSocket. */
  createSocket?: (endpoint: ResolvedEndpoint) => SocketLike;
  /** Runs after every successful (re)connect, with whether it was the first. */
  onConnect?: (info: { first: boolean; url: string }) => void;
  onStatus?: (status: 'connecting' | 'open' | 'closed', detail?: string) => void;
  minDelayMs?: number;
  maxDelayMs?: number;
  /** Events kept while disconnected; older ones are dropped (open-service repairs gaps by snapshot). */
  maxBuffered?: number;
};

type Handler = (event: any) => void;

const defaultCreateSocket = ({ url, headers }: ResolvedEndpoint): SocketLike => {
  const WS = (globalThis as any).WebSocket;
  if (!WS) throw new Error('No global WebSocket; pass createSocket.');
  // React Native's WebSocket takes headers as a third argument; browsers ignore extra arguments.
  return headers ? new WS(url, undefined, { headers }) : new WS(url);
};

export function createReconnectingTransport(options: ReconnectingTransportOptions) {
  const {
    resolve,
    createSocket = defaultCreateSocket,
    onConnect,
    onStatus,
    minDelayMs = 500,
    maxDelayMs = 10_000,
    maxBuffered = 500,
  } = options;

  let handler: Handler | undefined;
  let socket: SocketLike | undefined;
  let open = false;
  let stopped = false;
  let connectedOnce = false;
  let attempt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const buffer: string[] = [];

  const scheduleReconnect = () => {
    if (stopped || timer) return;
    const wait = Math.min(minDelayMs * 2 ** attempt, maxDelayMs);
    attempt += 1;
    timer = setTimeout(() => {
      timer = undefined;
      void connect();
    }, wait);
  };

  const connect = async () => {
    if (stopped) return;
    onStatus?.('connecting');
    let endpoint: ResolvedEndpoint;
    try {
      const resolved = await resolve();
      endpoint = typeof resolved === 'string' ? { url: resolved } : resolved;
    } catch (error) {
      onStatus?.('closed', `resolve failed: ${String(error)}`);
      scheduleReconnect();
      return;
    }
    let s: SocketLike;
    try {
      s = createSocket(endpoint);
    } catch (error) {
      onStatus?.('closed', `socket failed: ${String(error)}`);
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
      onStatus?.('open', endpoint.url);
      for (const data of buffer.splice(0)) s.send(data);
      onConnect?.({ first, url: endpoint.url });
    };
    s.onmessage = ({ data }) => {
      if (socket !== s || typeof data !== 'string') return;
      let event: any;
      try {
        event = JSON.parse(data);
      } catch {
        return;
      }
      if (event?.type === 'ping') {
        s.send(JSON.stringify({ type: 'pong' }));
        return;
      }
      handler?.(event);
    };
    s.onerror = () => {};
    s.onclose = (ev) => {
      if (socket !== s) return;
      open = false;
      socket = undefined;
      onStatus?.('closed', ev?.reason || (ev?.code ? `code ${ev.code}` : undefined));
      scheduleReconnect();
    };
  };

  void connect();

  return {
    setHandler(next: Handler) {
      handler = next;
    },
    send(event: unknown) {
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
        timer = undefined;
      }
      attempt = 0;
      const s = socket;
      socket = undefined;
      open = false;
      s?.close();
      void connect();
    },
    close() {
      stopped = true;
      if (timer) clearTimeout(timer);
      socket?.close();
      socket = undefined;
      open = false;
    },
  };
}

export type ReconnectingTransport = ReturnType<typeof createReconnectingTransport>;
