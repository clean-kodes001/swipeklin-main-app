// Customer/src/state/slices/rootReducer.ts
import { combineReducers } from '@reduxjs/toolkit';

import app from './appSlice';
import user from './userSlice';
import ui from './uiSlice';
import data from './dataSlice';
import history from './historySlice';
import bookings from './bookingsSlice';
import payment from './paymentSlice';
import chat from './chatSlice';
import notification from './notificationSlice';
import activeClean from './activeCleanSlice';
import authIntent from './authIntentSlice';

export const rootReducer = combineReducers({
  app,
  user,
  ui,
    authIntent,
  data,
  history,
  bookings,
  payment,
  chat,
  notification,
  activeClean,
});

export type RootState = ReturnType<typeof rootReducer>;