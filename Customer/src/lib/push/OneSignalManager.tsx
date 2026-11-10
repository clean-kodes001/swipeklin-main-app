// Customer/src/lib/push/OneSignalManager.tsx
// Mounts inside PushAndSocketHost (authed-only). All logs under [PUSH].
//
// Expo notes:
//   - `react-native-onesignal` has no default export — import the named `OneSignal`.
//   - Push notifications do NOT work in Expo Go. Use a dev build
//     (`eas build --profile development` / `npx expo run:ios` / `npx expo run:android`).

import React, { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import * as OneSignalModule from 'react-native-onesignal';

import { Client } from '../api/client';
import { HISTORY } from '../api/endpoints';
import { setPendingRatingFromNotification } from '../../state/slices/userSlice';
import type { AppDispatch } from '../../state/store';
import type { RootState } from '../../state/slices/rootReducer';
import { getClean } from '../../state/actions/dashboard/getClean';
import { navigate } from '../../navigation/navigationRef';

const ONESIGNAL_APP_ID = '303c52a7-5ef3-463d-9567-8eef348f7dab';

const log = (...args: any[]) => console.log('ONESIGNAL [PUSH]', ...args);
const warn = (...args: any[]) => console.warn('ONESIGNAL [PUSH]', ...args);
const err = (...args: any[]) => console.error('ONESIGNAL [PUSH]', ...args);

// Named export is the canonical API. Fall back to `.default` for interop.
const OneSignal: any =
  (OneSignalModule as any)?.OneSignal ??
  (OneSignalModule as any)?.default ??
  null;

log('import(react-native-onesignal) resolved', {
  keys: OneSignalModule ? Object.keys(OneSignalModule) : null,
  hasOneSignal: !!OneSignal,
});

let oneSignalBootstrapped = false;

const bootstrapOneSignal = async () => {
  log('bootstrap: enter', { oneSignalBootstrapped });
  if (oneSignalBootstrapped) {
    log('bootstrap: already initialized, skipping');
    return;
  }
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

  const before = OneSignal.Notifications?.permission;
  log('bootstrap: permission before request =', before);

  try {
    log('bootstrap: requestPermission(true)');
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
      warn('bootstrap: requestPermission NOT AVAILABLE on Notifications');
    }
  } catch (e) {
    err('bootstrap: requestPermission threw synchronously', e);
  }

  try {
    log('bootstrap: calling getIdAsync…');
    const subId = await OneSignal.User?.pushSubscription?.getIdAsync?.();
    log('bootstrap: subscription id =', subId ?? 'NULL');
  } catch (e) {
    warn('bootstrap: getIdAsync threw', e);
  }

  try {
    const sub = OneSignal.User?.pushSubscription;
    log('bootstrap: pushSubscription object =', !!sub, {
      hasAddEventListener: !!sub?.addEventListener,
      optedIn: sub?.optedIn,
    });
    sub?.addEventListener?.('change', (state: any) => {
      log('subscription change', {
        id: state?.current?.id,
        optedIn: state?.current?.optedIn,
        token: state?.current?.token ? '<token>' : null,
      });
    });
  } catch (e) {
    warn('bootstrap: addEventListener(change) threw', e);
  }

  try {
    OneSignal.Notifications?.addEventListener?.(
      'foregroundWillDisplay',
      (event: any) => {
        log('🟢 foreground notification received', {
          title: event?.notification?.title,
          body: event?.notification?.body,
          additionalData: event?.notification?.additionalData,
        });
      },
    );
    log('bootstrap: foregroundWillDisplay listener attached');
  } catch (e) {
    warn('bootstrap: addEventListener(foregroundWillDisplay) threw', e);
  }

  oneSignalBootstrapped = true;
  log('bootstrap: done, oneSignalBootstrapped = true');
};

// Delay between navigating to Home and dispatching pendingRating, so the
// Home screen can mount / become focused before the TipModal is asked to
// render on top of it.
const NAV_TO_HOME_SETTLE_MS = 260;

export const OneSignalManager: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const userId = useSelector(
    (s: RootState) => (s.user.user as any)?.id ?? null,
  );
  const linkedUserRef = useRef<string | null>(null);

  useEffect(() => {
    log('mounted', { hasOneSignal: !!OneSignal });
    if (!OneSignal) {
      warn('module not installed — skip effect');
      return;
    }

    log('effect: Notifications object present =', !!OneSignal.Notifications, {
      hasAddEventListener: !!OneSignal.Notifications?.addEventListener,
    });

    bootstrapOneSignal().catch((e) => err('bootstrapOneSignal rejected', e));
 
    let clickSub: any = undefined;
    try {
      log('effect: registering click listener');
      clickSub = OneSignal.Notifications?.addEventListener?.(
        'click',
        async (event: any) => {
          log('🔔 notification clicked', {
            title: event?.notification?.title,
            body: event?.notification?.body,
            additionalData: event?.notification?.additionalData,
          });

          // Always refresh cleanData so Home is up to date regardless of what
          // the click handler decides to do next.
          try {
            log('click: dispatching getClean()');
            dispatch(getClean());
            log('click: getClean() dispatched (sync)');
          } catch (e) {
            warn('click: dispatch(getClean()) threw', e);
          }

          try {
            const data = event?.notification?.additionalData;

            if (data?.type !== 'cleaning_ended' || !data?.clean_id) {
              log('click: not a cleaning_ended event — done', {
                type: data?.type,
                clean_id: data?.clean_id,
              });
              return;
            }

            const cleanId = String(data.clean_id);

            // ── ALWAYS show the tip sheet on cleaning_ended tap ─────
            // Per product requirement: as long as the user taps the
            // cleaning-ended notification, the tip sheet must appear —
            // whether or not the user already reviewed / tipped.
            //
            // The tip sheet (TipModal) lives inside HomeScreen's tree.
            // Two things are required to make it visible:
            //
            //  1. Home must be the focused screen, otherwise the modal
            //     renders behind whatever tab is showing.
            //
            //  2. pendingRating must change on this dispatch. Redux
            //     compares by equality, so dispatching the SAME id again
            //     would be a no-op and the HomeScreen effect would not
            //     re-run. We null-then-set to force the effect to fire.

            // (1) Navigate to Home tab.
            try {
              navigate('Main', {
                screen: 'Tabs',
                params: { screen: 'Home' },
              });
              log('click: navigated to Home tab');
            } catch (e) {
              warn('click: navigate to Home failed', e);
            }

            // (2) Null-then-set the pendingRating so the HomeScreen
            //     pendingRating effect re-fires and calls setShowTipModal.
            dispatch(setPendingRatingFromNotification(null as any));
            setTimeout(() => {
              log(
                'click: (post-nav) dispatch setPendingRatingFromNotification',
                cleanId,
              );
              dispatch(setPendingRatingFromNotification(cleanId));
            }, NAV_TO_HOME_SETTLE_MS);

            return;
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
      log('cleanup: removing click listener');
      try {
        clickSub?.remove?.();
      } catch (e) {
        warn('cleanup: remove threw', e);
      }
    };
  }, [dispatch]);

  // Link the OneSignal subscription to the logged-in user so the backend can
  // target this device with `include_external_user_ids`.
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