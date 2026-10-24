// src/hooks/useGlobalCleanSocket.ts
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Pusher from 'pusher-js/react-native';
import Echo from 'laravel-echo';

import pusherConfig from '../../pusher.json';
import type { RootState } from '../state/store';
import {
  setCleanRequest,
  setAcceptedCleanRequest,
  setPendingRating,
  resetCleanFlow,
} from '../state/slices/userSlice';
import type { Cleaner } from '../domain/models/clean';

// pusher-js ships as `Pusher.Pusher` in some bundles and `Pusher.default`
// in others — the constructor is behind one of those.
const PusherConstructor =
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (Pusher as any)?.Pusher ?? (Pusher as any)?.default ?? Pusher;

const pusherConfigForRuntime =
  Platform.OS === 'ios' && __DEV__
    ? {
        ...pusherConfig,
        restServer: 'http://localhost:8000',
        httpHost: 'localhost',
        authEndpoint: 'http://localhost:8000/api/broadcasting/auth',
        wsHost: 'localhost',
      }
    : pusherConfig;

interface RawCleanEvent {
  clean:
    | null
    | {
        id?: string;
        status?: number;
        created_at?: string;
        clean?: {
          clean_amend?: unknown;
        } & Record<string, unknown>;
      };
}

/**
 * Global listener for the cleaner's clean-request channel.
 *
 * WHY: Home is a *lazy* bottom-tab. If its own Echo subscription only starts
 * when the user opens that tab, incoming requests are missed when the app
 * happens to be on any other tab. Mounting this at the Cleaner app root keeps
 * the subscription alive everywhere and removes the polling loop (plus the
 * loading-state blink it caused).
 *
 * It only updates Redux state — it deliberately does NOT dispatch any API
 * fetch, so there is never a global loading flash from a socket event.
 */
export const useGlobalCleanSocket = (): void => {
  const dispatch = useDispatch();
  const userId = useSelector((s: RootState) => s.user.user?.id);
  const [token, setToken] = useState<string | null>(null);

  // Keep the bearer token in sync (login / logout / token refresh).
  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem('accessToken')
      .then((t) => {
        if (mounted) setToken(t);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [userId]);

  useEffect(() => {
    if (!token || !userId) return;

    let echo: Echo<'pusher'> | null = null;
    const channelName = `clean.${userId}`;

    try {
      const client = new PusherConstructor(pusherConfigForRuntime.key, {
        ...pusherConfigForRuntime,
        wsPort: Number(pusherConfigForRuntime.wsPort),
        wssPort: Number(pusherConfigForRuntime.wssPort),
        auth: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
        userAuthentication: {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/json',
          },
        },
      });

      echo = new Echo({ broadcaster: 'pusher', client });

      echo.private(channelName).listen('Clean', (e: RawCleanEvent) => {
        // 1. Amendment fired — refresh the accepted job in place
        if (e?.clean?.clean?.clean_amend) {
          dispatch(setAcceptedCleanRequest(e.clean as unknown as Cleaner));
          return;
        }

        // 2. Customer cancelled the request entirely
        if (e?.clean === null) {
          dispatch(resetCleanFlow());
          return;
        }

        // 3. Job ended — show the rating screen
        if (e?.clean?.status === 10) {
          dispatch(setPendingRating(e.clean.id ?? null));
          dispatch(resetCleanFlow());
          return;
        }

        // 4. New unaccepted request — needs a fresh 30s timer anchor
        if (e?.clean?.status === 0 && e?.clean?.clean) {
          const payload = {
            ...(e.clean.clean as unknown as Cleaner),
            timeOfMatch: e.clean.created_at,
          };
          dispatch(setCleanRequest(payload as unknown as Cleaner));
          return;
        }

        // 5. Anything else — ignore. Any API refresh is the caller's job.
      });
    } catch (err) {
      // Never crash the app because a socket failed to initialise
      // eslint-disable-next-line no-console
      console.log('useGlobalCleanSocket: setup failed', err);
    }

    return () => {
      try {
        echo?.leave?.(channelName);
        echo?.disconnect?.();
      } catch {
        // ignore
      }
    };
  }, [token, userId, dispatch]);
};

export default useGlobalCleanSocket;