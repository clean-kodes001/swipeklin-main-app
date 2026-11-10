// Cleaner/store/reducer/historySlice.js
import { createSlice } from '@reduxjs/toolkit';
import { getHistory } from '../actions/history/getHistory';

const initialState = {
  history: null,
  historyData: [],
  pending: false,
  allPending: false,
  error: null,
};

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    setHistoryData: (state, action) => {
      state.historyData = Array.isArray(action.payload) ? action.payload : [];
    },
    resetHistory: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(getHistory.pending, (state) => {
        if (!state.history) state.allPending = true;
        state.pending = true;
      })
      .addCase(getHistory.fulfilled, (state, action) => {
        state.pending = false;
        state.allPending = false;
        state.history = action.payload ?? null;
        state.historyData = action.payload?.histories?.data ?? [];
      })
      .addCase(getHistory.rejected, (state) => {
        state.pending = false;
        state.allPending = false;
      });
  },
});

export const { setHistoryData, resetHistory } = historySlice.actions;
export default historySlice.reducer;