// Cleaner/lib/socket/useCleanerChatSocket.js
import {useEffect, useRef} from 'react';
import {useDispatch} from 'react-redux';
import {
  incrementMessageCount,
  setMessageCount,
  setPendingRating,
} from '../../Cleaner/store/reducer/userSlice';

const CHAT_EVENT = '.chat.message';
const CLEAN_EVENT = 'Clean';
const RATING_STATUSES = [7, 10];

const TAG = '[CLEANER-SOCKET]';
const log = (...a) => console.log(TAG, ...a);
const warn = (...a) => console.warn(TAG, ...a);

/**
 * Owns two channels for the cleaner:
 *  - presence chat.<cleanId>  → unread chat badge
 *  - private clean.<userId>   → status 7/10 → pendingRating (opens rate screen)
 */
export const useCleanerChatSocket = ({echo, userId, cleanId}) => {
  const dispatch = useDispatch();
  const meRef = useRef(userId);
  meRef.current = userId;

  // ── Hook-level: log whenever inputs change ───────────────────────────
  useEffect(() => {
    log('hook args changed', {
      hasEcho: !!echo,
      hasDispatch: !!dispatch,
      userId: userId ?? null,
      userIdType: typeof userId,
      cleanId: cleanId ?? null,
      cleanIdType: typeof cleanId,
    });
    if (!echo) {
      warn('⚠️ echo is null/undefined — no channel will subscribe');
    }
    if (!userId) {
      warn('⚠️ userId is null — chat + clean channels will skip');
    }
    if (!cleanId) {
      warn(
        '⚠️ cleanId is null — chat presence channel will skip ' +
          '(badge will never increment)',
      );
    }
  }, [echo, userId, cleanId, dispatch]);

  // ── Chat presence channel → unread badge ─────────────────────────────
  useEffect(() => {
    log('chat effect: start', {
      hasEcho: !!echo,
      hasUserId: !!userId,
      hasCleanId: !!cleanId,
      cleanId,
    });

    if (!echo || !cleanId || !userId) {
      log('chat effect: SKIP subscribe — missing dependency', {
        hasEcho: !!echo,
        hasCleanId: !!cleanId,
        hasUserId: !!userId,
      });
      return;
    }

    const channelName = `chat.${cleanId}`;
    log('chat effect: joining presence channel', channelName);

    let channel;
    try {
      channel = echo.join(channelName);
      log('chat effect: echo.join returned', {
        hasChannel: !!channel,
        hasListen: typeof channel?.listen === 'function',
        hasHere: typeof channel?.here === 'function',
        hasSubscribed: typeof channel?.subscribed === 'function',
        hasError: typeof channel?.error === 'function',
      });
    } catch (e) {
      warn('chat effect: echo.join THREW', e);
      return;
    }

    // Presence lifecycle logs — these tell you if the channel is actually alive
    try {
      channel
        .here((users) => {
          log('chat presence: here', {
            channelName,
            count: Array.isArray(users) ? users.length : 'n/a',
            users,
          });
        })
        .joining((user) => {
          log('chat presence: joining', {channelName, user});
        })
        .leaving((user) => {
          log('chat presence: leaving', {channelName, user});
        })
        .error((err) => {
          warn('chat presence: subscription ERROR', {channelName, err});
        });
    } catch (e) {
      warn('chat effect: registering presence handlers threw', e);
    }

    const onChat = (payload) => {
      const senderId = Number(
        payload?.user?.id ?? payload?.message?.sender_id ?? 0,
      );
      const meId = Number(meRef.current);

      log('chat message RECEIVED', {
        channelName,
        meId,
        senderId,
        rawUser: payload?.user,
        rawSenderId: payload?.message?.sender_id,
        payloadKeys: payload ? Object.keys(payload) : null,
        willIncrement: senderId !== 0 && senderId !== meId,
      });

      if (senderId === 0) {
        warn(
          'chat message: senderId resolved to 0 — cannot tell if it is me, skipping increment',
          payload,
        );
        return;
      }
      if (senderId === meId) {
        log('chat message: from myself — skipping increment');
        return;
      }

      log('chat message: → dispatch(incrementMessageCount())');
      dispatch(incrementMessageCount());
    };

    try {
      channel.listen(CHAT_EVENT, onChat);
      log('chat effect: listening on event', CHAT_EVENT, 'channel', channelName);
    } catch (e) {
      warn('chat effect: channel.listen THREW', e);
    }

    return () => {
      log('chat effect: cleanup — leaving', channelName);
      try {
        channel.stopListening?.(CHAT_EVENT);
        log('chat effect: stopListening ok', channelName);
      } catch (e) {
        warn('chat effect: stopListening threw', e);
      }
      try {
        echo.leave(channelName);
        log('chat effect: echo.leave ok', channelName);
      } catch (e) {
        warn('chat effect: echo.leave threw', e);
      }
    };
  }, [echo, cleanId, userId, dispatch]);

  // ── Private clean channel → detect status 7/10 → set pendingRating ───
  useEffect(() => {
    log('clean effect: start', {
      hasEcho: !!echo,
      hasUserId: !!userId,
      userId,
    });

    if (!echo || !userId) {
      log('clean effect: SKIP subscribe — missing dependency', {
        hasEcho: !!echo,
        hasUserId: !!userId,
      });
      return;
    }

    const channelName = `clean.${userId}`;
    log('clean effect: subscribing to private', channelName);

    let channel;
    try {
      channel = echo.private(channelName);
      log('clean effect: echo.private returned', {
        hasChannel: !!channel,
        hasListen: typeof channel?.listen === 'function',
        hasSubscribed: typeof channel?.subscribed === 'function',
        hasError: typeof channel?.error === 'function',
      });
    } catch (e) {
      warn('clean effect: echo.private THREW', e);
      return;
    }

    try {
      channel
        .subscribed(() => log('clean channel: SUBSCRIBED', channelName))
        .error((err) =>
          warn('clean channel: subscription ERROR', {channelName, err}),
        );
    } catch (e) {
      warn('clean effect: registering subscribe/error handlers threw', e);
    }

    const onClean = (e) => {
      const status = Number(e?.clean?.status ?? 0);
      const cleanRawId = e?.clean?.id;
      const willSet = RATING_STATUSES.includes(status) && cleanRawId != null;

      log('clean event RECEIVED', {
        channelName,
        status,
        cleanId: cleanRawId,
        hasClean: !!e?.clean,
        cleanKeys: e?.clean ? Object.keys(e.clean) : null,
        willSetPendingRating: willSet,
      });

      if (willSet) {
        log('clean event: → dispatch(setPendingRating(', cleanRawId, '))');
        dispatch(setPendingRating(cleanRawId));
      } else if (RATING_STATUSES.includes(status) && cleanRawId == null) {
        warn(
          'clean event: status is terminal but e.clean.id is missing — cannot set pendingRating',
          e?.clean,
        );
      }
    };

    try {
      channel.listen(CLEAN_EVENT, onClean);
      log('clean effect: listening on event', CLEAN_EVENT, 'channel', channelName);
    } catch (e) {
      warn('clean effect: channel.listen THREW', e);
    }

    return () => {
      log('clean effect: cleanup — stopListening', channelName);
      try {
        channel.stopListening?.(CLEAN_EVENT);
      } catch (e) {
        warn('clean effect: stopListening threw', e);
      }
    };
  }, [echo, userId, dispatch]);
};