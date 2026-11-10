// Customer/src/state/slices/authIntentSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type IntendedRole = 'customer' | 'cleaner';

interface AuthIntentState {
  role: IntendedRole | null;
}

const initialState: AuthIntentState = { role: null };

const authIntentSlice = createSlice({
  name: 'authIntent',
  initialState,
  reducers: {
    setIntendedRole: (s, a: PayloadAction<IntendedRole>) => {
      s.role = a.payload;
    },
    clearIntendedRole: (s) => {
      s.role = null;
    },
  },
});

export const { setIntendedRole, clearIntendedRole } = authIntentSlice.actions;
export default authIntentSlice.reducer;