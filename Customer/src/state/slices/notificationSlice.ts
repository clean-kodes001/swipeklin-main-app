// Customer/src/state/slices/notificationSlice.ts
import { createSlice } from '@reduxjs/toolkit';

interface NotificationState {
  notify: boolean | null;
}

const initialState: NotificationState = { notify: null };

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    setNotify(state) {
      state.notify = true;
    },
  },
});

export const { setNotify } = notificationSlice.actions;
export default notificationSlice.reducer;