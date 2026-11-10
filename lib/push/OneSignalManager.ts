// Cleaner/src/lib/push/OneSignalManager.tsx
// Mounts inside the Redux Provider (see App.tsx). Authed-only behavior:
// links OneSignal external_user_id to the logged-in cleaner and handles
// `cleaning_ended` / `rating` push taps, plus chat-message unread badges.
//
// Expo notes:
//   - `react-native-onesignal` has NO default export — import the named `OneSignal`.
//   - Push does NOT work in Expo Go. Use a dev build
//     (`eas build --profile development` / `npx expo run:ios` / `npx expo run:android`).

import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as OneSignalModule from 'react-native-onesignal';
import { AppDispatch, RootState } from '../../Cleaner/store/store';
import { incrementMessageCount, setMessageCount, setPendingRating, setPendingRatingFromNotification } from '../../Cleaner/store/reducer/userSlice';
import { HISTORY } from '../../Cleaner/config/apis';
import { Client } from '../../Cleaner/config/client';


const ONESIGNAL_APP_ID = 'ddccaa61-5e9c-430e-a9c7-70bc62cbc6e2';

const log = (...a: any[]) => console.log('ONESIGNAL [PUSH-CLEANER]', ...a);
const warn = (...a: any[]) => console.warn('ONESIGNAL [PUSH-CLEANER]', ...a);
const err = (...a: any[]) => console.error('ONESIGNAL [PUSH-CLEANER]', ...a);

// Named export is canonical; fall back to `.default` for interop safety.
const OneSignal: any =
  (OneSignalModule as any)?.OneSignal ??
  (OneSignalModule as any)?.default ??
  null;

log('import(react-native-onesignal) resolved', {
  keys: OneSignalModule ? Object.keys(OneSignalModule) : null,
  hasOneSignal: !!OneSignal,
});

let oneSignalBootstrapped = false;

// ── Chat-push detection heuristic ───────────────────────────────────
// Backend pushes:
//   title: "<Sender Name> new message"
//   body:  "<message text>"
// We match that pattern and skip non-chat pushes explicitly.
const looksLikeChatMessage = (notification: any): boolean => {
  const title = String(notification?.title ?? '').toLowerCase();
  const body = String(notification?.body ?? '').toLowerCase();

  if (title.includes('new cleaning request')) return false;
  if (title.includes('cleaning ended') || title.includes('cleaning_ended'))
    return false;
  if (title.includes('new message')) return true;
  if (title.includes('sent you a message')) return true;
  if (title.includes('new chat')) return true;
  if (body.startsWith('new message') || body.startsWith('new chat'))
    return true;
  return false;
};

const bootstrapOneSignal = async () => {
  log('bootstrap: enter', { oneSignalBootstrapped });
  if (oneSignalBootstrapped) return;
  if (!OneSignal) {
    warn('bootstrap: OneSignal missing — push disabled');
    return;
  }

  try {
    log('bootstrap: initialize(', ONESIGNAL_APP_ID, ')');
    OneSignal.initialize(ONESIGNAL_APP_ID);
    log('bootstrap: initialize returned OK');
  } catch (e) {
    err('bootstrap: initialize threw', e);
    return;
  }

  log('bootstrap: permission before =', OneSignal.Notifications?.permission);
  try {
    const p = OneSignal.Notifications?.requestPermission?.(true);
    Promise.resolve(p)
      .then((r: any) =>
        log(
          'bootstrap: requestPermission resolved ->',
          r,
          '| permission now =',
          OneSignal.Notifications?.permission,
        ),
      )
      .catch((e: any) => err('bootstrap: requestPermission rejected', e));
    if (!OneSignal.Notifications?.requestPermission) {
      warn('bootstrap: requestPermission NOT AVAILABLE');
    }
  } catch (e) {
    err('bootstrap: requestPermission threw', e);
  }

  try {
    const subId = await OneSignal.User?.pushSubscription?.getIdAsync?.();
    log('bootstrap: subscription id =', subId ?? 'NULL');
  } catch (e) {
    warn('bootstrap: getIdAsync threw', e);
  }

  try {
    OneSignal.User?.pushSubscription?.addEventListener?.(
      'change',
      (state: any) => {
        log('subscription change', {
          id: state?.current?.id,
          optedIn: state?.current?.optedIn,
        });
      },
    );
  } catch (e) {
    warn('bootstrap: addEventListener(change) threw', e);
  }

  // NOTE: `foregroundWillDisplay` is registered inside the component effect
  // below (not here) so it can dispatch to Redux. Registering it in both
  // places would double-count every chat push.

  oneSignalBootstrapped = true;
  log('bootstrap: done');
};

export const OneSignalManager: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const userId = useSelector(
    (s: RootState) => (s.user.user as any)?.id ?? null,
  );
  const linkedUserRef = useRef<string | null>(null);

  // Dedupe for foreground chat pushes (Android OEMs sometimes deliver twice).
  const recentForegroundRef = useRef<Map<string, number>>(new Map());
  const FOREGROUND_DEDUPE_MS = 1500;

  const isDuplicateForeground = (notification: any): boolean => {
    const key = `${notification?.title ?? ''}|${notification?.body ?? ''}`;
    const now = Date.now();
    const last = recentForegroundRef.current.get(key) ?? 0;
    if (now - last < FOREGROUND_DEDUPE_MS) return true;
    recentForegroundRef.current.set(key, now);
    if (recentForegroundRef.current.size > 50) {
      for (const [k, ts] of recentForegroundRef.current) {
        if (now - ts > 60_000) recentForegroundRef.current.delete(k);
      }
    }
    return false;
  };

  // ── Foreground + click handling ────────────────────────────────
  useEffect(() => {
    log('mounted', { hasOneSignal: !!OneSignal });
    if (!OneSignal) {
      warn('module not installed — skip effect');
      return;
    }

    bootstrapOneSignal().catch((e) => err('bootstrapOneSignal rejected', e));

    let foregroundSub: any;
    let clickSub: any;

    // Foreground: app is OPEN and a push arrives.
    try {
      foregroundSub = OneSignal.Notifications?.addEventListener?.(
        'foregroundWillDisplay',
        (event: any) => {
          const notification = event?.notification;
          log('🟢 foreground notification received', {
            title: notification?.title,
            body: notification?.body,
            additionalData: notification?.additionalData,
          });

          const data = notification?.additionalData;

          // cleaning_ended → set pending rating (nav is handled by click,
          // or by Home.jsx's focus effect once pendingRating changes).
          if (data?.type === 'cleaning_ended') {
            const cleanId = data?.clean_id ?? data?.cleaner_id ?? data?.clean;
            if (cleanId) {
              log('foreground: cleaning_ended → setPendingRating', cleanId);
              dispatch(setPendingRating(String(cleanId)));
            }
          }

          // Chat message → increment unread badge (deduped).
          if (
            looksLikeChatMessage(notification) &&
            !isDuplicateForeground(notification)
          ) {
            log('💬 chat push → incrementMessageCount()');
            dispatch(incrementMessageCount());
          }

          // Still show the tray notification so the user sees it.
          try {
            event?.getNotification?.()?.display?.();
          } catch (e) {
            warn('foreground: display() threw', e);
          }
        },
      );
      log('effect: foreground listener registered', {
        hasSub: !!foregroundSub,
      });
    } catch (e) {
      err('effect: addEventListener(foregroundWillDisplay) threw', e);
    }

    // Click: user tapped a push from the tray / notification center.
    try {
      clickSub = OneSignal.Notifications?.addEventListener?.(
        'click',
        async (event: any) => {
          const notification = event?.notification;
          log('🔔 notification clicked', {
            title: notification?.title,
            body: notification?.body,
            additionalData: notification?.additionalData,
          });

          try {
            const data = notification?.additionalData;

            // `cleaning_ended` — customer finished a job; open rating CTA.
            if (data?.type === 'cleaning_ended' && (data?.clean_id || data?.cleaner_id)) {
              const cleanId = data.clean_id ?? data.cleaner_id ?? data.clean;
              log(
                'click: cleaning_ended for clean_id =',
                cleanId,
                '— fetching history…',
              );
              const url = `${HISTORY}/${cleanId}`;
              const res = await Client({
                method: 'GET',
                path: url,
                processError: false,
              });
              const history = (res as any)?.data?.history;
              if (history && !history.review) {
                log('click: → setPendingRating', cleanId);
                dispatch(setPendingRatingFromNotification(String(cleanId)));
              } else {
                log('click: skipping rating (missing or already reviewed)');
              }
              return;
            }

            // Chat message push → open chatroom, clear badge.
            if (looksLikeChatMessage(notification)) {
              log('click: chat push → open chatroom, clear badge');
              try {
                const { navigate } = require('@/Cleaner/lib/navigation/navigationRef');
                navigate?.('chatroom');
              } catch (e) {
                warn('click: navigationRef unavailable', e);
              }
              dispatch(setMessageCount(0));
              return;
            }

            log('click: unhandled type', data?.type);
          } catch (e) {
            warn('click handler threw', e);
          }
        },
      );
      log('effect: click listener registered', {
        hasSub: !!clickSub,
        hasRemove: !!clickSub?.remove,
      });
    } catch (e) {
      err('effect: addEventListener(click) threw', e);
    }

    return () => {
      log('cleanup: removing notification listeners');
      try {
        foregroundSub?.remove?.();
      } catch (e) {
        warn('cleanup: remove(foregroundWillDisplay) threw', e);
      }
      try {
        clickSub?.remove?.();
      } catch (e) {
        warn('cleanup: remove(click) threw', e);
      }
    };
  }, [dispatch]);

  // ── Link / unlink external_user_id ─────────────────────────────
  useEffect(() => {
    if (!OneSignal) return;

    if (userId == null) {
      if (linkedUserRef.current != null) {
        log('user logout — OneSignal.logout()');
        try {
          OneSignal.logout?.();
        } catch (e) {
          warn('OneSignal.logout threw', e);
        }
        linkedUserRef.current = null;
        recentForegroundRef.current.clear();
      }
      return;
    }

    const externalId = String(userId);
    if (linkedUserRef.current === externalId) return;
    linkedUserRef.current = externalId;

    (async () => {
      try {
        log('OneSignal.login(', externalId, ')');
        await OneSignal.login?.(externalId);
        log('OneSignal.login returned OK');
        const back = await OneSignal.User?.getExternalId?.();
        log('bootstrap: external user id =', back ?? 'NULL');
      } catch (e) {
        warn('OneSignal.login threw', e);
        linkedUserRef.current = null;
      }
    })();
  }, [userId]);

  log('render OneSignalManager');
  return null;
};

export default OneSignalManager;