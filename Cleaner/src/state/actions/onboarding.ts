// src/state/actions/onboarding.ts
//
// Demo-only. Every thunk succeeds immediately (with a small delay so
// loading states are visible). To wire a real API later, replace the
// block marked `// REAL API` with a `Client(...)` call — nothing else
// needs to change in the caller.

import { createAsyncThunk } from '@reduxjs/toolkit';
import { setUser, logout } from '../slices/userSlice';
import { setAuthenticated, setUnauthenticated, clearData } from '../slices/dataSlice';
import { mockUser } from '../../domain/mocks';
import type { User } from '../../domain/models/user';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ─── LOGIN ───────────────────────────────────────────────────────────
interface LoginPayload {
  username: string;
  password: string;
  device_name?: string;
}

export const login = createAsyncThunk(
  'onboarding/login',
  async (payload: LoginPayload) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: LOGIN, data: payload });
    // REAL API: return data.user;
    return { ...mockUser, email: payload.username || mockUser.email };
  },
);

// ─── LOGOUT ──────────────────────────────────────────────────────────
export const logoutThunk = createAsyncThunk(
  'onboarding/logout',
  async (_, { dispatch }) => {
    await sleep(200);
    // REAL API: await Client({ method: 'GET', path: LOGOUT });
    dispatch(logout());
    dispatch(clearData());
  },
);

// ─── REGISTER ────────────────────────────────────────────────────────
interface RegisterPayload {
  email: string;
  device_name?: string;
  referral_code?: string;
}

export const register = createAsyncThunk(
  'onboarding/register',
  async (payload: RegisterPayload) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: REGISTER, data: payload });
    return { user: { ...mockUser, email: payload.email }, registered: true };
  },
);

// ─── FORGOT PASSWORD ─────────────────────────────────────────────────
interface ForgotPasswordPayload {
  username: string;
  device_name?: string;
}

export const forgotPassword = createAsyncThunk(
  'onboarding/forgotPassword',
  async (_payload: ForgotPasswordPayload) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: FORGOTPASSWORD, data: payload });
    return 'Code sent';
  },
);

// ─── FORGOT PASSWORD OTP VERIFY ─────────────────────────────────────
interface ForgotOtpPayload extends ForgotPasswordPayload {
  otp: string;
}

export const forgotPasswordOtpVerify = createAsyncThunk(
  'onboarding/forgotOtpVerify',
  async (payload: ForgotOtpPayload) => {
    await sleep(400);
    // REAL API: const { data } = await Client({ method: 'POST', path: FORGOTPASSWORD, data: payload });
    return payload;
  },
);

// ─── AUTHENTICATED (who am I?) ───────────────────────────────────────
export const getAuthenticated = createAsyncThunk(
  'onboarding/authenticated',
  async (_, { dispatch }) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: AUTHENTICATED });

    dispatch(setUser(mockUser as User));
    dispatch(
      setAuthenticated({
        clean_types: [
          { id: 1, name: 'Standard Clean' },
          { id: 2, name: 'Deep Clean' },
          { id: 3, name: 'Move-in / Move-out' },
        ],
        training_videos: [],
      }),
    );

    return mockUser;
  },
);

// ─── UNAUTHENTICATED (public config) ─────────────────────────────────
export const getUnauthenticated = createAsyncThunk(
  'onboarding/unauthenticated',
  async (_, { dispatch }) => {
    await sleep(200);
    // REAL API: const { data } = await Client({ method: 'GET', path: UNAUTHENTICATED });

    dispatch(
      setUnauthenticated({
        countries: [
          { id: 1, name: 'Canada' },
          { id: 2, name: 'Nigeria' },
        ],
        states: [{ id: 9, name: 'Ontario', country_id: 1 }],
        cities: [{ id: 1, name: 'Toronto', state_id: 9 }],
        gender: [
          { id: 1, name: 'Male' },
          { id: 2, name: 'Female' },
          { id: 0, name: "Don't wish to self identify" },
        ],
        clean_types: [
          { id: 1, name: 'Standard Clean' },
          { id: 2, name: 'Deep Clean' },
          { id: 3, name: 'Move-in / Move-out' },
        ],
      }),
    );
  },
);