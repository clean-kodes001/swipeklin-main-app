// src/state/store.ts
import { configureStore } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  createTransform,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { rootReducer } from './rootReducer';

// Strip ephemeral job telemetry on logout / cold-start so we never restore
// a stale GPS fix or an in-flight photo upload chip.
const stripEphemeralUserState = createTransform(
  (inbound: any) => {
    const { livePosition, monitoring, ...rest } = inbound ?? {};
    return rest;
  },
  (outbound: any) => ({
    ...outbound,
    livePosition: null,
    monitoring: { awaySince: null, lastSampleAt: null, permissionState: null },
  }),
  { whitelist: ['user'] },
);

const persistConfig = {
  key: 'cleaner-root',
  storage: AsyncStorage,
  blacklist: ['notification', 'ui', 'chat', 'history', 'payment', 'log'],
  transforms: [stripEphemeralUserState],
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      immutableCheck: false,
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type AppDispatch = typeof store.dispatch;
export type { RootState } from './rootReducer';