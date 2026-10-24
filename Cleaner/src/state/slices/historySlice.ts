// src/state/slices/historySlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { HistoryRow } from '../../domain/models/history';

interface HistoryState {
  historyData: HistoryRow[];
  pending: boolean;
  allPending: boolean;
  error: string | null;
}

const initialState: HistoryState = {
  historyData: [],
  pending: false,
  allPending: false,
  error: null,
};

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    setHistory(state, action: PayloadAction<HistoryRow[]>) {
      state.historyData = action.payload;
    },
    setPending(state, action: PayloadAction<boolean>) {
      state.pending = action.payload;
    },
    setAllPending(state, action: PayloadAction<boolean>) {
      state.allPending = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    resetHistory() {
      return initialState;
    },
  },
});

export const { setHistory, setPending, setAllPending, setError, resetHistory } =
  historySlice.actions;
export default historySlice.reducer;