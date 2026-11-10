// Customer/src/lib/auth/useDeepLinkAuth.ts
// NOTE: the root App.tsx already listens for auth-callback and dispatches
// completeGoogleLogin. Prefer that. This hook is only kept if you have a
// legacy flow that still needs it, and it should be mounted in exactly
// one place.

import { useEffect, useRef } from 'react';
import { Linking } from 'react-native';
import { useDispatch } from 'react-redux';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { storage, KEYS } from '../storage';
import { setUser } from '../../state/slices/userSlice';
import type { AppDispatch } from '../../state/store';

const DEEP_LINK_PROCESSED_TTL_MS = 5 * 60 * 1000;
const LOGOUT_COOLDOWN_MS = 10_000;

export const useDeepLinkAuth = (onAuthed: (user: any) => void): void => {
  const dispatch = useDispatch<AppDispatch>();
  const handledRef = useRef(false);
  const processingRef = useRef(false);

  const onAuthedRef = useRef(onAuthed);
  useEffect(() => {
    onAuthedRef.current = onAuthed;
  }, [onAuthed]);

  useEffect(() => {
    const canProcess = async (): Promise<boolean> => {
      const isLoggedIn = await AsyncStorage.getItem(KEYS.IS_LOGGED_IN);
      if (isLoggedIn === 'true') return false;

      const logoutTs = await AsyncStorage.getItem(KEYS.LOGOUT_TIMESTAMP);
      if (logoutTs && Date.now() - Number(logoutTs) < LOGOUT_COOLDOWN_MS) {
        return false;
      }

      const processed = await AsyncStorage.getItem(KEYS.DEEP_LINK_PROCESSED);
      if (processed === 'true') {
        const ts = await AsyncStorage.getItem(KEYS.DEEP_LINK_TIMESTAMP);
        const age = ts ? Date.now() - Number(ts) : Infinity;
        if (age > DEEP_LINK_PROCESSED_TTL_MS) {
          await AsyncStorage.multiRemove([
            KEYS.DEEP_LINK_PROCESSED,
            KEYS.DEEP_LINK_TIMESTAMP,
          ]);
          return true;
        }
        return false;
      }

      return true;
    };

    const handle = async (url: string) => {
      if (processingRef.current || handledRef.current) return;
      if (!url || !url.includes('auth-callback')) return;

      // Mark handled BEFORE any await or parse, so a failure can't retry
      // on every remount and cause "Maximum update depth exceeded".
      handledRef.current = true;

      const ok = await canProcess().catch(() => false);
      if (!ok) return;

      try {
        processingRef.current = true;

        const query = url.split('?')[1] ?? '';
        const params = new URLSearchParams(query);
        const access = params.get('access_token');
        const refresh = params.get('refresh_token');
        const userRaw = params.get('user');
        if (!access || !userRaw) return;

        // URLSearchParams already decoded once. Do NOT decode again.
        const user = JSON.parse(userRaw);

        await storage.set(KEYS.ACCESS_TOKEN, access);
        if (refresh) await storage.set(KEYS.REFRESH_TOKEN, refresh);
        await storage.set(KEYS.USER, user);
        await storage.set(KEYS.IS_LOGGED_IN, true);

        await AsyncStorage.multiSet([
          [KEYS.DEEP_LINK_PROCESSED, 'true'],
          [KEYS.DEEP_LINK_TIMESTAMP, String(Date.now())],
        ]);

        dispatch(setUser(user));
        onAuthedRef.current(user);
      } catch (err) {
        console.log('[DEEPLINK] error', err);
      } finally {
        processingRef.current = false;
      }
    };

    const sub = Linking.addEventListener('url', e => {
      void handle(e.url);
    });

    Linking.getInitialURL()
      .then(url => {
        if (url) void handle(url);
      })
      .catch(() => {});

    return () => {
      sub.remove();
    };
  }, [dispatch]);
};