// Cleaner/store/reducer/logSlice.js
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  logs: [],
  enabled: __DEV__,
};

const logSlice = createSlice({
  name: 'log',
  initialState,
  reducers: {
    addLog: (state, action) => {
      if (!state.enabled) return;
      state.logs.push({
        at: new Date().toISOString(),
        entry: action.payload,
      });
      if (state.logs.length > 500) state.logs.shift();
    },
    clearLogs: (state) => {
      state.logs = [];
    },
    setEnabled: (state, action) => {
      state.enabled = !!action.payload;
    },
  },
});

export const { addLog, clearLogs, setEnabled } = logSlice.actions;
export default logSlice.reducer;