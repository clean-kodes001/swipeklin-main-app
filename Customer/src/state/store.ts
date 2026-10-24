// src/state/store.ts
import { configureStore } from '@reduxjs/toolkit';

// ── Customer slices ─────────────────────────────────────────────────
import appReducer from './slices/appSlice';
import bookingReducer from './slices/bookingSlice';
import activeCleanReducer from './slices/activeCleanSlice';

// ── Cleaner slices (supersets of the Customer originals) ───────────
import userReducer from '../../../Cleaner/src/state/slices/userSlice';
import historyReducer from '../../../Cleaner/src/state/slices/historySlice';
import paymentReducer from '../../../Cleaner/src/state/slices/paymentSlice';
import chatReducer from '../../../Cleaner/src/state/slices/chatSlice';
import logReducer from '../../../Cleaner/src/state/slices/logSlice';
import notificationReducer from '../../../Cleaner/src/state/slices/notificationSlice';
import uiReducer from '../../../Cleaner/src/state/slices/uiSlice';
import dataReducer from '../../../Cleaner/src/state/slices/dataSlice';

// ── Dev seed ────────────────────────────────────────────────────────
import {
  mockUser,
  mockPayments,
  mockPayoutConfig,
  mockHistory,
} from '../../../Cleaner/src/domain/mocks';

export const store = configureStore({
  reducer: {
    app: appReducer,
    user: userReducer,           // Cleaner userSlice (superset)
    booking: bookingReducer,     // Customer
    activeClean: activeCleanReducer, // Customer
    history: historyReducer,     // Cleaner
    payment: paymentReducer,     // Cleaner
    chat: chatReducer,           // Cleaner
    log: logReducer,
    notification: notificationReducer,
    ui: uiReducer,
    data: dataReducer,
  },
  middleware: (getDefault) =>
    getDefault({
      serializableCheck: false,
      immutableCheck: false,
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// ── DEV seed — makes the Cleaner dashboard appear on boot ───────────
if (__DEV__) {
  store.dispatch({ type: 'user/setUser', payload: mockUser });
  store.dispatch({ type: 'user/setPayment', payload: mockPayoutConfig });
  store.dispatch({ type: 'payment/setPayments', payload: mockPayments });
  store.dispatch({ type: 'history/setHistory', payload: mockHistory });

  // eslint-disable-next-line no-console
  console.log('📦 Seeded Cleaner store — role:', mockUser.role);
}