// Customer/src/state/store.ts
import { configureStore } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  createMigrate,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { rootReducer } from './slices/rootReducer';

/**
 * Migration map.
 * Each entry is the migrator applied for a *specific* version.
 * We bump to version 2 → drops every persisted key from the old shape.
 *
 * The keys "profile" and "log" were part of a previous store schema.
 * Bumping the version tells redux-persist to discard them once and
 * rehydrate from the current reducer map (app, user, ui, authIntent, …).
 */
const migrations = {
  2: (state: any) => {
    console.log('[🔍 persist] migrating to v2 — dropping stale keys');
    // Return an empty state → redux-persist will rebuild from reducers.
    return undefined as any;
  },
};

const persistConfig = {
  key: 'root',
  storage: AsyncStorage,
  blacklist: [
    'ui',
    'notification',
    'bookings',
    'history',
    'payment',
    'chat',
    'activeClean',
    'authIntent',
  ],
  version: 2,                              // ← bump (was 0/1)
  migrate: createMigrate(migrations, { debug: true }),
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: getDefault =>
    getDefault({
      serializableCheck: false,
      immutableCheck: false,
    }),
});

export const persistor = persistStore(store);

export type AppDispatch = typeof store.dispatch;