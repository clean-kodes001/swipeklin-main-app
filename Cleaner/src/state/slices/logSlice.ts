// src/state/slices/logSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface LogEntry {
  time: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

interface LogState {
  logs: LogEntry[];
}

const initialState: LogState = { logs: [] };

const logSlice = createSlice({
  name: 'log',
  initialState,
  reducers: {
    appendLog(state, action: PayloadAction<LogEntry>) {
      state.logs.push(action.payload);
      if (state.logs.length > 200) state.logs.shift();
    },
    clearLogs() {
      return initialState;
    },
  },
});

export const { appendLog, clearLogs } = logSlice.actions;
export default logSlice.reducer;