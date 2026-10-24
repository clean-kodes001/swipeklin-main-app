// src/state/slices/historySlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { Booking } from '../../domain/models/booking';

interface HistoryState {
  items: Booking[];
}

const initialState: HistoryState = { items: [] };

const historySlice = createSlice({
  name: 'history',
  initialState,
  reducers: {
    setHistory(state, action: PayloadAction<Booking[]>) {
      state.items = action.payload;
    },
  },
});

export const { setHistory } = historySlice.actions;
export default historySlice.reducer;