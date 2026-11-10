// Customer/src/state/slices/dataSlice.ts
import { createSlice } from '@reduxjs/toolkit';

import { unAuthenticated } from '../actions/onboarding/unAuthenticated';
import { authenticated } from '../actions/onboarding/authenticated';

interface DataState {
  unAuthenticated: any | null;
  authenticated: any | null;
  pending: boolean;
  error: string | null;
}

const initialState: DataState = {
  unAuthenticated: null,
  authenticated: null,
  pending: false,
  error: null,
};

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    setUnAuthenticated(state, action) {
      state.unAuthenticated = action.payload;
    },
    setAuthenticated(state, action) {
      state.authenticated = action.payload;
    },
  },
  extraReducers: builder => {
    builder.addCase(unAuthenticated.pending, state => {
      state.pending = true;
    });
    builder.addCase(unAuthenticated.fulfilled, (state, action) => {
      state.pending = false;
      state.unAuthenticated = action.payload;
      state.error = null;
    });
    builder.addCase(unAuthenticated.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? null;
    });

    builder.addCase(authenticated.pending, state => {
      state.pending = true;
    });
    builder.addCase(authenticated.fulfilled, (state, action) => {
      state.pending = false;
      state.authenticated = action.payload;
      state.error = null;
    });
    builder.addCase(authenticated.rejected, (state, action) => {
      state.pending = false;
      state.error = action.error?.message ?? null;
    });
  },
});

export const { setUnAuthenticated, setAuthenticated } = dataSlice.actions;
export default dataSlice.reducer;