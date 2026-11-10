// Customer/src/state/slices/historySlice.ts
import { createSlice } from '@reduxjs/toolkit';
import { getHistory } from '../actions/history/getHistory';
import { getOneHistory } from '../actions/history/getOneHistory';

interface HistoryState {
  history: any;
  historyDetails: any | null;
  pending: boolean;
  allPending: boolean;
  pendingDelete: boolean;
  error: any | null;
}

const initialState: HistoryState = {
  history: null,
  historyDetails: null,
  pending: false,
  allPending: false,
  pendingDelete: false,
  error: null,
};

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    clearHistoryDetails(state) {
      state.historyDetails = null;
    },
  },
  extraReducers: (builder) => {
    // ── getHistory (list) ──────────────────────────────────
    builder
      .addCase(getHistory.pending, (state) => {
        state.allPending = true;
        state.error = null;
      })
      .addCase(getHistory.fulfilled, (state, action) => {
        state.allPending = false;
        state.history = action.payload;
      })
      .addCase(getHistory.rejected, (state, action) => {
        state.allPending = false;
        state.error = action.payload ?? action.error;
      });

    // ── getOneHistory (details) ───────────────────────────
    builder
      .addCase(getOneHistory.pending, (state) => {
        state.pending = true;
        state.historyDetails = null; // clear stale data on new fetch
        state.error = null;
      })
      .addCase(getOneHistory.fulfilled, (state, action) => {
        state.pending = false;
        state.historyDetails = action.payload;
      })
      .addCase(getOneHistory.rejected, (state, action) => {
        state.pending = false;
        state.historyDetails = null; // don't keep error body here
        state.error = action.payload ?? action.error;
      });
  },
});

export const { clearHistoryDetails } = historySlice.actions;
export default historySlice.reducer;