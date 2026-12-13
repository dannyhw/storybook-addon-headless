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
type SocketLike = {
    onopen: ((ev?: unknown) => void) | null;
    onmessage: ((ev: {
        data: unknown;
    }) => void) | null;
    onclose: ((ev?: {
        code?: number;
        reason?: string;
    }) => void) | null;
    onerror: ((ev?: unknown) => void) | null;
    send(data: string): void;
    close(): void;
};
type ResolvedEndpoint = {
    url: string;
    headers?: Record<string, string>;
};
type ReconnectingTransportOptions = {
    /** Where to connect now. Called before every attempt; throw (or reject) to retry later. */
    resolve: () => Promise<string | ResolvedEndpoint> | string | ResolvedEndpoint;
    /** Opens a socket. Defaults to the global WebSocket. */
    createSocket?: (endpoint: ResolvedEndpoint) => SocketLike;
    /** Runs after every successful (re)connect, with whether it was the first. */
    onConnect?: (info: {
        first: boolean;
        url: string;
    }) => void;
    onStatus?: (status: 'connecting' | 'open' | 'closed', detail?: string) => void;
    minDelayMs?: number;
    maxDelayMs?: number;
    /** Events kept while disconnected; older ones are dropped (open-service repairs gaps by snapshot). */
    maxBuffered?: number;
};
type Handler = (event: any) => void;
declare function createReconnectingTransport(options: ReconnectingTransportOptions): {
    setHandler(next: Handler): void;
    send(event: unknown): void;
    readonly isOpen: boolean;
    /** Drops the current socket and reconnects now (for example after the app resumes). */
    reconnect(): void;
    close(): void;
};
type ReconnectingTransport = ReturnType<typeof createReconnectingTransport>;

export { type ReconnectingTransport, type ReconnectingTransportOptions, type ResolvedEndpoint, type SocketLike, createReconnectingTransport };
