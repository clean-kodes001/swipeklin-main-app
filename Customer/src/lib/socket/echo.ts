// Customer/src/lib/socket/echo.ts
//
// Pusher + Laravel Echo factory. Rebuilds when the token changes.
//
// CRITICAL:
//  - teardown() does NOT call echo.leaveAllChannels(). Channels are owned by
//    useCleanSocket/useChatSocket module Maps and live for the session.
//  - teardown() DOES notify registered listeners so those Maps can be cleared.
//    Without this, after a token change / socket rebuild the Maps held stale
//    channel handles, `isChannelSubscribed` returned true on a dead reference,
//    and the hook never re-subscribed — the customer app went deaf to
//    accept / amend / enroute / arrived events.
//  - getChannelState() gives the hooks a THREE-STATE verdict ('subscribed' |
//    'pending' | 'dead') so they never evict a channel that is mid-subscribe.

import AsyncStorage from '@react-native-async-storage/async-storage';
import PusherModule from 'pusher-js/react-native';
import Echo from 'laravel-echo';

import { KEYS } from '../storage';

const PUSHER_CONFIG = {
  key: 'dev-swipeklin-live-server-app-key',
  appId: 'dev-swipeklin-live-server-app-id',
  cluster: 'mt1',
  encrypted: true,
  restServer: 'https://dev.swipeklin.com',
  httpHost: 'dev.swipeklin.com',
  authEndpoint: 'https://dev.swipeklin.com/api/broadcasting/auth',
  wsHost: 'dev-ws.swipeklin.com',
  wsPort: 443,
  wssPort: 443,
  enabledTransports: ['ws', 'wss'] as const,
  forceTLS: true,
} as const;

const TOKEN_KEY = 'accessToken';

let client: any = null;
let echo: any | null = null;
let cachedToken: string | null = null;
let building: Promise<any | null> | null = null;

const log = (...args: any[]) => console.log('[PUSHER]', ...args);
const warn = (...args: any[]) => console.warn('[PUSHER]', ...args);
const err = (...args: any[]) => console.error('[PUSHER]', ...args);

const resolvePusherCtor = (mod: any): any => {
  if (typeof mod === 'function') return mod;
  if (typeof mod?.Pusher === 'function') return mod.Pusher;
  if (typeof mod?.default === 'function') return mod.default;
  if (typeof mod?.default?.Pusher === 'function') return mod.default.Pusher;
  if (typeof mod?.default?.default === 'function') return mod.default.default;
  return null;
};

const PusherCtor = resolvePusherCtor(PusherModule);
if (!PusherCtor) {
  err('could not resolve Pusher constructor — private channels will not connect');
}

const shortToken = (t: string | null) =>
  t ? `${t.slice(0, 12)}… (len=${t.length})` : 'NULL';

const readToken = async (): Promise<string | null> => {
  const fromStorage =
    (await AsyncStorage.getItem(TOKEN_KEY)) ??
    (await AsyncStorage.getItem(KEYS.ACCESS_TOKEN));
  log('readToken: storage →', shortToken(fromStorage));
  return fromStorage ?? null;
};

// ─── Teardown notification bus ────────────────────────────────────────
// Hooks register here so they can clear their per-channel Maps when the
// socket is rebuilt (token change) or destroyed (logout).
type TeardownListener = () => void;
const teardownListeners = new Set<TeardownListener>();

export const onEchoTeardown = (cb: TeardownListener): (() => void) => {
  teardownListeners.add(cb);
  return () => {
    teardownListeners.delete(cb);
  };
};

const teardown = (reason: string) => {
  log('teardown:', reason);
  echo = null;
  if (client) {
    try {
      client.disconnect();
      log('teardown: client.disconnect() called');
    } catch (e) {
      warn('teardown: disconnect threw', e);
    }
    client = null;
  }
  cachedToken = null;

  // Notify subscribers so their module Maps stop holding dead channels.
  for (const cb of Array.from(teardownListeners)) {
    try {
      cb();
    } catch (e) {
      warn('teardown listener threw', e);
    }
  }
};

export const getEcho = async (): Promise<any | null> => {
  if (!PusherCtor) {
    err('getEcho: no PusherCtor resolved at module load — aborting');
    return null;
  }
  if (building) {
    log('getEcho: build already in flight — awaiting it');
    return building;
  }

  building = (async () => {
    const token = await readToken();

    if (!token) {
      log('getEcho: no token → returning null');
      if (echo || client) teardown('no token');
      return null;
    }

    if (echo && cachedToken === token) {
      log('getEcho: cache HIT (same token), reusing');
      return echo;
    }

    if (echo || client) {
      log('getEcho: token changed — rebuilding (NOT leaving channels directly)');
      teardown('token changed');
    }

    if (__DEV__) PusherCtor.logToConsole = true;

    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    };

    log('getEcho: constructing Pusher →', {
      key: PUSHER_CONFIG.key,
      wsHost: PUSHER_CONFIG.wsHost,
      wsPort: PUSHER_CONFIG.wsPort,
      forceTLS: PUSHER_CONFIG.forceTLS,
      authEndpoint: PUSHER_CONFIG.authEndpoint,
      tokenUsed: shortToken(token),
    });

    try {
      client = new PusherCtor(PUSHER_CONFIG.key, {
        ...PUSHER_CONFIG,
        auth: { headers },
        userAuthentication: { headers },
      });
      log('getEcho: Pusher constructed, state =', client.connection.state);

      client.connection.bind('state_change', (s: any) =>
        log(`socket state: ${s.previous} → ${s.current}`),
      );
      client.connection.bind('connected', () =>
        log('socket connected, socket_id =', client.connection.socket_id),
      );
      client.connection.bind('disconnected', () => log('socket disconnected'));
      client.connection.bind('error', (e: any) =>
        err(
          'socket error:',
          e?.error?.data?.code,
          e?.error?.data?.message ?? e?.error ?? e,
        ),
      );
      client.connection.bind('unavailable', () =>
        warn('socket unavailable (backend unreachable)'),
      );
      client.connection.bind('failed', () =>
        err('socket failed (cannot connect)'),
      );
    } catch (e: any) {
      err('Pusher constructor threw:', e?.message ?? e);
      throw e;
    }

    try {
      echo = new Echo({
        broadcaster: 'pusher',
        client,
      });
      log('getEcho: Echo constructed — returning client');
    } catch (e: any) {
      err('Echo constructor threw:', e?.message ?? e);
      throw e;
    }

    cachedToken = token;
    return echo;
  })().finally(() => {
    building = null;
  });

  return building;
};

export const getPusherClient = (): any | null => client;

export const destroyEcho = (): void => {
  teardown('destroyEcho() called explicitly');
};

/**
 * Stamp a channel object with its creation time so getChannelState() can
 * apply a grace window before declaring it dead.
 */
export const markChannelCreated = (channel: any): void => {
  if (channel && !(channel as any).__createdAt) {
    try {
      (channel as any).__createdAt = Date.now();
    } catch {
      /* ignore */
    }
  }
};

/**
 * Three-state verdict:
 *  - 'subscribed' — channel received subscription_succeeded
 *  - 'pending'    — socket in flux OR subscribe in flight (do NOT evict)
 *  - 'dead'       — channel is definitely gone
 *
 * The pending window is 5s from channel creation. That is enough for any
 * realistic auth + subscribe round-trip; beyond that, treat it as dead so
 * a permanently broken subscription can self-heal.
 */
const PENDING_GRACE_MS = 5000;

export const getChannelState = (
  channelName: string,
): 'subscribed' | 'pending' | 'dead' => {
  if (!client) return 'dead';
  const connState = client.connection?.state;
  // While the socket is connecting / reconnecting, any verdict is unsafe.
  if (connState !== 'connected') return 'pending';

  const ch = client?.channels?.channels?.[channelName];
  if (!ch) return 'dead';
  if (ch.subscribed) return 'subscribed';

  const createdAt: number = (ch as any).__createdAt ?? 0;
  if (createdAt && Date.now() - createdAt < PENDING_GRACE_MS) return 'pending';
  return 'dead';
};

/**
 * Backwards-compat shim (some call sites may still import it).
 * Returns true for BOTH 'subscribed' and 'pending' so the caller does not
 * evict a channel that is mid-subscribe.
 */
export const isChannelSubscribed = (channelName: string): boolean => {
  const s = getChannelState(channelName);
  return s !== 'dead';
};