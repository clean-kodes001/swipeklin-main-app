// Cleaner/store/reducer/dataSlice.js
import { createSlice } from '@reduxjs/toolkit';
import { unAuthenticated } from '../actions/onboarding/unAuthenticated';
import { authenticated } from '../actions/onboarding/authenticated';

const initialState = {
  unAuthenticated: null,
  authenticated: null,
  pending: false,
  error: null,
};

const dataSlice = createSlice({
  name: 'data',
  initialState,
  reducers: {
    setUnauthenticated: (state, action) => {
      state.unAuthenticated = action.payload ?? null;
    },
    setAuthenticated: (state, action) => {
      state.authenticated = action.payload ?? null;
    },
    resetData: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(unAuthenticated.pending, (state) => {
        state.pending = true;
      })
      .addCase(unAuthenticated.fulfilled, (state, action) => {
        state.pending = false;
        state.unAuthenticated = action.payload ?? null;
      })
      .addCase(unAuthenticated.rejected, (state) => {
        state.pending = false;
      })
      .addCase(authenticated.pending, (state) => {
        state.pending = true;
      })
      .addCase(authenticated.fulfilled, (state, action) => {
        state.pending = false;
        state.authenticated = action.payload ?? null;
      })
      .addCase(authenticated.rejected, (state) => {
        state.pending = false;
      });
  },
});

export const { setUnauthenticated, setAuthenticated, resetData } = dataSlice.actions;
export default dataSlice.reducer;