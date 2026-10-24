// src/state/slices/dataSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export interface UnauthenticatedData {
  countries?: { id: number; name: string }[];
  states?: { id: number; name: string; country_id: number }[];
  cities?: { id: number; name: string; state_id: number }[];
  gender?: { id: number; name: string }[];
  clean_types?: { id: number; name: string }[];
  training_videos?: { title: string; video: string }[];
}

export interface AuthenticatedData {
  clean_types?: { id: number; name: string }[];
  training_videos?: { title: string; video: string }[];
}

interface DataState {
  unAuthenticated: UnauthenticatedData | null;
  authenticated: AuthenticatedData | null;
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
    setUnauthenticated(state, action: PayloadAction<UnauthenticatedData | null>) {
      state.unAuthenticated = action.payload;
    },
    setAuthenticated(state, action: PayloadAction<AuthenticatedData | null>) {
      state.authenticated = action.payload;
    },
    clearData() {
      return initialState;
    },
  },
});

export const { setUnauthenticated, setAuthenticated, clearData } = dataSlice.actions;
export default dataSlice.reducer;