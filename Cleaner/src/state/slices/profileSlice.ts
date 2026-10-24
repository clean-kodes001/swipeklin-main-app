// src/state/slices/profileSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ProfileState {
  completeProfileStage: number;
  pending: boolean;
  success: boolean;
  error: string | null;
}

const initialState: ProfileState = {
  completeProfileStage: 1,
  pending: false,
  success: false,
  error: null,
};

const profileSlice = createSlice({
  name: 'profile',
  initialState,
  reducers: {
    setStage(state, action: PayloadAction<number>) {
      state.completeProfileStage = action.payload;
    },
    setPending(state, action: PayloadAction<boolean>) {
      state.pending = action.payload;
    },
    setSuccess(state, action: PayloadAction<boolean>) {
      state.success = action.payload;
    },
    setError(state, action: PayloadAction<string | null>) {
      state.error = action.payload;
    },
    resetProfile() {
      return initialState;
    },
  },
});

export const { setStage, setPending, setSuccess, setError, resetProfile } = profileSlice.actions;
export default profileSlice.reducer;