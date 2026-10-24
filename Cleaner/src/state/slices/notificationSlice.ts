// src/state/slices/notificationSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface NotificationState {
  notify: boolean;
}

const initialState: NotificationState = { notify: false };

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    setNotify(state, action: PayloadAction<boolean>) {
      state.notify = action.payload;
    },
  },
});

export const { setNotify } = notificationSlice.actions;
export default notificationSlice.reducer;