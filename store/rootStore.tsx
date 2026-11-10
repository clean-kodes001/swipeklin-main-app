// /store/rootStore.tsx
import React, { useEffect, useRef } from 'react';
import { Provider as ReduxProvider, useSelector } from 'react-redux';

import { store as cleanerStore } from '../Cleaner/store/store';
import {
  setUser as setCleanerUser,
  logOut as cleanerLogout,
} from '../Cleaner/store/reducer/userSlice';
import { getOnboardingStatus } from '../Cleaner/store/actions/profile/getOnboardingStatus';
import { getProfile as getCleanerProfile } from '../Cleaner/store/actions/profile/getProfile';

import type { RootState } from '../Customer/src/state/slices/rootReducer';

export type AppRole = 'customer' | 'cleaner' | null;

export function getRole(user: any): AppRole {
  if (!user) return null;
  if (user.role === 'cleaner' || Number(user.role_id) === 2) return 'cleaner';
  if (user.role === 'customer' || Number(user.role_id) === 1) return 'customer';
  return null;
}

/**
 * Lives INSIDE the cleaner ReduxProvider. Its only job is to mirror
 * the customer-store user into the cleaner store. Because it's mounted
 * below the provider, its dispatch only affects its own subtree — no
 * "update during render of a different component" warning.
 */
const CleanerStoreHydrator: React.FC<{
  user: any;
  children: React.ReactNode;
}> = ({ user, children }) => {
  const hydratedForIdRef = useRef<string | number | null>(null);

  // Mount-time dispatch (safe — after paint)
  useEffect(() => {
    if (!user) {
      if (hydratedForIdRef.current != null) {
        cleanerStore.dispatch(cleanerLogout());
        hydratedForIdRef.current = null;
      }
      return;
    }
    if (hydratedForIdRef.current === user.id) return;
    hydratedForIdRef.current = user.id;

    console.log('[🔍 CleanerStoreHydrator] mirroring user', user.id);
    cleanerStore.dispatch(setCleanerUser(user));
    Promise.allSettled([
      cleanerStore.dispatch(getCleanerProfile() as any),
      cleanerStore.dispatch(getOnboardingStatus() as any),
    ]);
  }, [user]);

  return <>{children}</>;
};

export const StoreSwitcher: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const user = useSelector((s: RootState) => s.user.user);
  const role = getRole(user);

  if (role !== 'cleaner') {
    // Not a cleaner: passthrough, no dispatch, no provider swap.
    return <>{children}</>;
  }

  // Wrap in the cleaner store, and mount a hydrator INSIDE it so mirroring
  // happens after paint (safe), not during render (warning).
  return (
    <ReduxProvider store={cleanerStore}>
      <CleanerStoreHydrator user={user}>{children}</CleanerStoreHydrator>
    </ReduxProvider>
  );
};