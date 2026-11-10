// Customer/src/lib/socket/useChatSocket.ts
//
// Presence channel `chat.${cleanId}`. On incoming message we schedule a
// debounced getClean() to sync messageCount — matching the old app.
//
// NOTE: `useCleanSocket` ALSO owns the presence chat channel (for the
// unread badge). This hook is kept for screens that want the raw payload
// (e.g. ChatRoom in-place message append). Both go through the same
// module-level registry so there is exactly one underlying channel per
// cleanId — they don't fight each other.

import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { getEcho, getChannelState, markChannelCreated } from './echo';
import { getClean } from '../../state/actions/dashboard/getClean';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';

export interface IncomingChatMessage {
  message: { message: string; type?: 'text' | 'image' };
  user: { id: number; name?: string };
}

const TAG = '[PUSHER][chat]';
const log = (...args: any[]) => console.log(TAG, ...args);
const warn = (...args: any[]) => console.warn(TAG, ...args);

export const useChatSocket = (
  cleanId: string | number | null | undefined,
  onMessage?: (payload: IncomingChatMessage) => void,
): void => {
  const dispatch = useDispatch<AppDispatch>();
  const user = useSelector((s: RootState) => s.user.user);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  useEffect(() => {
    if (!cleanId || !user?.id) return;

    let cancelled = false;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;
    let channel: any = null;
    // Track the exact handler so we can detach ONLY our own listener on
    // cleanup, without touching other listeners (the badge listener owned
    // by useCleanSocket stays attached).
    const onChatMessage = (payload: IncomingChatMessage) => {
      if (cancelled) return;
      const sender = payload?.user;
      onMessageRef.current?.(payload);

      if (sender?.id !== user.id) {
        if (syncTimer) clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          if (cancelled) return;
          dispatch(getClean());
        }, 350);
      }
    };

    (async () => {
      const echo = await getEcho();
      if (cancelled || !echo) return;

      const channelName = `presence-chat.${cleanId}`;
      const state = getChannelState(channelName);

      if (state === 'subscribed' || state === 'pending') {
        // Re-use the SAME channel that useCleanSocket subscribed. Echo's
        // private/join returns the cached channel if the name matches, so
        // we don't create a second channel here.
        channel = echo.join(`chat.${cleanId}`);
        markChannelCreated(channel);
        log(`re-using ${channelName} (state=${state}) for ChatRoom listener`);
      } else {
        channel = echo.join(`chat.${cleanId}`);
        markChannelCreated(channel);
        channel
          .here(() => log(`presence here on ${channelName}`))
          .error((err: any) =>
            warn(`presence error on ${channelName}:`, err),
          );
        log(`joined ${channelName} (fresh)`);
      }

      channel.listen('.chat.message', onChatMessage);
      log(`listening on ${channelName} for .chat.message`);
    })();

    return () => {
      cancelled = true;
      if (syncTimer) clearTimeout(syncTimer);
      // Detach ONLY our handler. Do not call channel.leave() — the badge
      // listener owned by useCleanSocket must keep running.
      try {
        channel?.stopListening?.('.chat.message', onChatMessage);
      } catch {}
    };
  }, [cleanId, user?.id, dispatch]);
};