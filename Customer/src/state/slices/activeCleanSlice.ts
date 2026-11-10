// Customer/src/state/slices/activeCleanSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ActiveCleanState {
  clean: any | null;
}

const initialState: ActiveCleanState = { clean: null };

const activeCleanSlice = createSlice({
  name: 'activeClean',
  initialState,
  reducers: {
    setActiveClean(state, action: PayloadAction<any | null>) {
      state.clean = action.payload;
    },
    clearActiveClean(state) {
      state.clean = null;
    },
  },
});

export const { setActiveClean, clearActiveClean } = activeCleanSlice.actions;
export default activeCleanSlice.reducer;