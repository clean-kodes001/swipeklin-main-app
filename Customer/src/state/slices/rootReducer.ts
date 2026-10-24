// Customer/src/state/rootReducer.ts
import { combineReducers } from '@reduxjs/toolkit';

// ── Cleaner slices (now part of the one true store) ────────────────
import user from '../../../../Cleaner/src/state/slices/userSlice';
import chat from '../../../../Cleaner/src/state/slices/chatSlice';
import history from '../../../../Cleaner/src/state/slices/historySlice';
import payment from '../../../../Cleaner/src/state/slices/paymentSlice';
import log from '../../../../Cleaner/src/state/slices/logSlice';
import notification from '../../../../Cleaner/src/state/slices/notificationSlice';
import ui from '../../../../Cleaner/src/state/slices/uiSlice';
import data from '../../../../Cleaner/src/state/slices/dataSlice';

export const rootReducer = combineReducers({
  user,
  chat,
  history,
  payment,
  log,
  notification,
  ui,
  data,
});

export type RootState = ReturnType<typeof rootReducer>;