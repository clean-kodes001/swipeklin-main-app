// src/state/slices/activeCleanSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { ActiveClean } from '../../domain/models/clean';

interface ActiveCleanState {
  clean: ActiveClean | null;
}

const initialState: ActiveCleanState = { clean: null };

const activeCleanSlice = createSlice({
  name: 'activeClean',
  initialState,
  reducers: {
    setActiveClean(state, action: PayloadAction<ActiveClean | null>) {
      state.clean = action.payload;
    },
    clearActiveClean(state) {
      state.clean = null;
    },
  },
});

export const { setActiveClean, clearActiveClean } = activeCleanSlice.actions;
export default activeCleanSlice.reducer;