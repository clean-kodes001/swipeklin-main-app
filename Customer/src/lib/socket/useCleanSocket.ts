// Customer/src/lib/socket/useCleanSocket.ts
//
// Owns the private `clean.${userId}` channel that carries accept / amend /
// enroute / arrived / started / ended events from the cleaner app.
// Also owns the presence `chat.${cleanId}` channel for the unread badge.
//
// CRITICAL INVARIANTS:
//   1. The listener is attached EXACTLY ONCE, at channel creation.
//   2. The hook's cleanup NEVER calls stopListening or channel.leave().
//      MainTabs re-renders on every authenticated()/getProfile() write, so if
//      cleanup stripped the listener, the channel would go deaf and the
//      customer would never see accept / amend / enroute / arrived events.
//   3. If the channel object in the module Map turns out to be dead, we EVICT
//      it and re-subscribe. A channel mid-subscribe is 'pending', NOT dead.
//   4. echo.ts notifies us on teardown so the Maps don't hold stale objects.
//   5. NEVER subscribe to the same channel from any other component. HomeScreen
//      used to also `echo.private('clean.' + userId)`, and its cleanup fired
//      `pusher:unsubscribe` on the shared channel — that is why events never
//      reached us. THIS FILE IS THE ONLY OWNER. 

import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';

import {
  getEcho,
  getPusherClient,
  getChannelState,
  markChannelCreated,
  onEchoTeardown,
} from './echo';
import {
  incrementMessageCount,
  setCleanerslocation,
  setPendingRatingFromNotification,
} from '../../state/slices/userSlice';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getClean } from '../../state/actions/dashboard/getClean';

const TAG = '[PUSHER][clean]';
const TAG_CHAT = '[PUSHER][chat]';
const log = (...args: any[]) => console.log('');
const logChat = (...args: any[]) => console.log('');
const warn = (...args: any[]) => console.warn('');
const warnChat = (...args: any[]) => console.warn('');

const CLEAN_EVENT = 'Clean';
const CHAT_EVENT = '.chat.message';
const REFETCH_DEBOUNCE_MS = 250;

const isPositionOnlyHeartbeat = (clean: any): boolean =>
  !!clean?.current_position &&
  clean?.id == null &&
  clean?.status == null &&
  clean?.clean_cleaners_status == null;

// ─── Module-level registry ────────────────────────────────────────
const cleanChannels = new Map<string, any>();
const chatChannels = new Map<string, any>();

// Synchronous locks set BEFORE any await. A second caller sees the lock
// and coalesces instead of spawning its own channel.
const cleanLock = new Set<string>();
const chatLock = new Set<string>();

// ─── Clean channel factory ────────────────────────────────────────
const ensureCleanChannel = (
  userId: string,
  dispatch: AppDispatch,
  isSessionAlive: () => boolean,
): Promise<any> => {
  const channelName = `private-clean.${userId}`;
  const existing = cleanChannels.get(userId);

  if (existing) {
    const state = getChannelState(channelName);
    if (state === 'subscribed') {
     // log('re-using live ' + channelName);
      return Promise.resolve(existing);
    }
    if (state === 'pending') {
     // log(channelName + ' is pending — coalescing, not evicting');
      return Promise.resolve(existing);
    }
    // state === 'dead'
   // log('evicting dead ' + channelName);
    try {
      existing.stopListening?.(CLEAN_EVENT);
    } catch {}
    cleanChannels.delete(userId);
  }

  if (cleanLock.has(userId)) {
   // log('coalescing ' + channelName + ' (lock held)');
    return Promise.resolve(cleanChannels.get(userId) ?? null);
  }
  cleanLock.add(userId);

  return (async () => {
    try {
      const echo = await getEcho();
      if (!echo) {
        warn('getEcho() returned null — cannot subscribe');
        return null;
      }

     // log('subscribing to private clean.' + userId);
      const channel = echo.private(`clean.${userId}`);
      markChannelCreated(channel);
      cleanChannels.set(userId, channel);

      let refetchTimer: ReturnType<typeof setTimeout> | null = null;
      const scheduleRefetch = (reason: string) => {
        if (refetchTimer) clearTimeout(refetchTimer);
        refetchTimer = setTimeout(() => {
          refetchTimer = null;
          if (!isSessionAlive()) return;
          dispatch(getClean());
        }, REFETCH_DEBOUNCE_MS);
      };

      channel.subscribed?.(() => log(''));

      channel.error?.((e: any) => {
        warn(
          '❌ clean channel error — evicting so next mount re-subscribes:',
          e?.error?.data?.code,
          e?.error?.data?.message ?? e,
        );
        cleanChannels.delete(userId);
      });

      // Attached ONCE. Never re-attached, never stripped.
      channel.listen(CLEAN_EVENT, (e: any) => {
        if (!isSessionAlive()) {
          warn('Clean event arrived but session is not alive — dropping');
          return;
        }
        const clean = e?.clean;
       // log('🔔 Clean event', clean);

        if (clean?.current_position) {
         // log('→ setCleanerslocation', clean.current_position);
          dispatch(setCleanerslocation({ ...clean, at: Date.now() }));
        }

        if (clean == null) {
          scheduleRefetch('clean is null — likely expired');
          return;
        }
        if (isPositionOnlyHeartbeat(clean)) {
         // log('→ heartbeat only (no refetch)');
          return;
        }
      if (clean?.status === 7 || clean?.status === 10) {
 // log('→ setPendingRatingFromNotification', clean.id);
  dispatch(setPendingRatingFromNotification(clean.id));
  scheduleRefetch(`status ${clean.status} — cleaning ended`);
  return;
}
        scheduleRefetch('state change');
      });

      return channel;
    } finally {
      cleanLock.delete(userId);
    }
  })();
};

// ─── Chat channel factory ─────────────────────────────────────────
const ensureChatChannel = (
  cleanId: string,
  dispatch: AppDispatch,
  getMe: () => number,
  isSessionAlive: () => boolean,
): Promise<any> => {
  const channelName = `presence-chat.${cleanId}`;
  const existing = chatChannels.get(cleanId);

  if (existing) {
    const state = getChannelState(channelName);
    if (state === 'subscribed') {
      logChat('re-using live ' + channelName);
      return Promise.resolve(existing);
    }
    if (state === 'pending') {
      logChat(channelName + ' is pending — coalescing, not evicting');
      return Promise.resolve(existing);
    }
    logChat('evicting dead ' + channelName);
    try {
      existing.stopListening?.(CHAT_EVENT);
    } catch {}
    chatChannels.delete(cleanId);
  }

  if (chatLock.has(cleanId)) {
    logChat('coalescing ' + channelName + ' (lock held)');
    return Promise.resolve(chatChannels.get(cleanId) ?? null);
  }
  chatLock.add(cleanId);

  return (async () => {
    try {
      const echo = await getEcho();
      if (!echo) {
        warnChat('getEcho() returned null — cannot subscribe');
        return null;
      }

      logChat('joining presence-chat.' + cleanId);
      const channel = echo.join(`chat.${cleanId}`);
      markChannelCreated(channel);
      chatChannels.set(cleanId, channel);

      channel
        .here((users: any[]) => logChat('presence here: ' + users.length))
        .joining((u: any) => logChat('presence joining', u))
        .leaving((u: any) => logChat('presence leaving', u))
        .error((err: any) => {
          warnChat('presence subscription error — evicting:', err);
          chatChannels.delete(cleanId);
        });

      channel.listen(CHAT_EVENT, (payload: any) => {
        if (!isSessionAlive()) return;
        const senderId = Number(
          payload?.user?.id ?? payload?.message?.sender_id ?? 0,
        );
        if (senderId === getMe() || senderId === 0) return;
        logChat('📩 chat.message → increment badge');
        dispatch(incrementMessageCount());
      });

      logChat('✅ listening on ' + channelName);
      return channel;
    } finally {
      chatLock.delete(cleanId);
    }
  })();
};

// ─── Hook ─────────────────────────────────────────────────────────
export const useCleanSocket = (): void => {
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((s: RootState) => s.user.user);
  const cleanId = useSelector((s: RootState) => s.user.clean?.id ?? null);

  const userRef = useRef(user);
  userRef.current = user;

  const sessionAliveRef = useRef<boolean>(!!user?.id);
  useEffect(() => {
    sessionAliveRef.current = !!user?.id;
  }, [user?.id]);

  // 0. Clear module Maps on socket teardown (token change / logout).
  useEffect(() => {
    const off = onEchoTeardown(() => {
     // log('echo torn down — clearing channel maps');
      cleanChannels.clear();
      chatChannels.clear();
      cleanLock.clear();
      chatLock.clear();
    });
    return off;
  }, []);

  // 1. Private clean channel — keyed by userId
  useEffect(() => {
    if (!user?.id) {
     // log('skip subscribe — no user.id');
      return;
    }
    const userId = String(user.id);
    const isSessionAlive = () => sessionAliveRef.current;

    void ensureCleanChannel(userId, dispatch, isSessionAlive);

    const appSub = AppState.addEventListener('change', (next: AppStateStatus) => {
     // log('AppState:', next);
      if (next !== 'active') return;
      const pusher = getPusherClient();
      if (pusher && pusher.connection?.state !== 'connected') {
       // log('foreground: reconnecting pusher…');
        try {
          pusher.connect();
        } catch (e) {
          warn('reconnect threw', e);
        }
      }
      // Re-assert the clean channel in case it was torn down while backgrounded.
      void ensureCleanChannel(userId, dispatch, isSessionAlive);
      if (user?.id) dispatch(getClean());
    });

    return () => {
      appSub.remove();
      // DO NOT stopListening or leave here. See file header — MainTabs
      // re-rendering must not silence the channel.
    };
  }, [dispatch, user?.id]);

  // 2. Logout teardown — only place that leaves channels
  useEffect(() => {
    if (user?.id) return;
    if (cleanChannels.size === 0 && chatChannels.size === 0) return;
   // log('logout — tearing down all channels');
    for (const [, ch] of cleanChannels) {
      try {
        ch.stopListening?.(CLEAN_EVENT);
        ch.leave?.();
      } catch {}
    }
    cleanChannels.clear();
    cleanLock.clear();
    for (const [, ch] of chatChannels) {
      try {
        ch.stopListening?.(CHAT_EVENT);
        ch.leave?.();
      } catch {}
    }
    chatChannels.clear();
    chatLock.clear();
  }, [user?.id]);

  // 3. Chat presence channel — keyed by cleanId
  useEffect(() => {
    if (!cleanId || !user?.id) {
      logChat('skip subscribe — cleanId =', cleanId, 'userId =', user?.id);
      return;
    }
    const key = String(cleanId);
    const isSessionAlive = () => sessionAliveRef.current;
    const getMe = () => Number(userRef.current?.id ?? 0);

    void ensureChatChannel(key, dispatch, getMe, isSessionAlive);
  }, [cleanId, user?.id, dispatch]);
};