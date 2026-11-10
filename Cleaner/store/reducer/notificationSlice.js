// Cleaner/store/reducer/notificationSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  notify: false,
  lastNotification: null,
  permissionGranted: null,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    setNotify: (state, action) => {
      state.notify = !!action.payload;
    },
    setLastNotification: (state, action) => {
      state.lastNotification = action.payload ?? null;
    },
    setPermissionGranted: (state, action) => {
      state.permissionGranted = !!action.payload;
    },
    reset: () => initialState,
  },
});

export const { setNotify, setLastNotification, setPermissionGranted } =
  notificationSlice.actions;
export default notificationSlice.reducer;