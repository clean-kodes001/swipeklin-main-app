// src/state/slices/userSlice.ts
import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import type { User } from '../../domain/models/user';

interface UserState {
  user: User | null;
  authed: boolean;
}

const initialState: UserState = { user: null, authed: false };

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser(state, action: PayloadAction<User | null>) {
      state.user = action.payload;
      state.authed = !!action.payload;
    },
    logout(state) {
      state.user = null;
      state.authed = false;
    },
  },
});

export const { setUser, logout } = userSlice.actions;
export default userSlice.reducer;