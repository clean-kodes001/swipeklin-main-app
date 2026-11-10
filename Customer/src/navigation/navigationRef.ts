// Customer/src/navigation/navigationRef.ts
//
// Global navigation reference so code outside the React tree (push handlers,
// notification callbacks, deep-link handlers) can call `navigate()` without
// access to `useNavigation()`.
//
// Wire it into NavigationContainer in App.tsx:
//   <NavigationContainer ref={navigationRef} ...>

import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();

/** Safe navigate — no-op if the container isn't ready yet. */
export function navigate(name: string, params?: any) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as never, params as never);
  } else {
    // Retry on next tick — the container is usually ready within one frame
    // after a push tap wakes the app.
    setTimeout(() => {
      if (navigationRef.isReady()) {
        navigationRef.navigate(name as never, params as never);
      } else {
        console.warn('[navigationRef] navigate skipped — container not ready', { name, params });
      }
    }, 100);
  }
}