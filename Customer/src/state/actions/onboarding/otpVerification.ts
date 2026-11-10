// Customer/src/state/actions/onboarding/otpVerification.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { REGISTER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { storage, KEYS } from '../../../lib/storage';
import type { User } from '../../../domain/models/user';

interface OtpPayload {
  email: string;
  otp: string;
  registered?: boolean;
  device_name?: string;
}

interface OtpResult {
  user?: User;
  token?: string;
}

export const otpVerification = createAsyncThunk<OtpResult, { data: OtpPayload }>(
  'user/otpVerification',
  async ({ data }, { rejectWithValue }) => {
    try {
      const res = await Client<{ token?: string; user?: User }>({
        method: 'POST',
        path: REGISTER,
        data,
        processError: false,
      });
      if (res.data?.token && res.data?.user) {
        await storage.set(KEYS.ACCESS_TOKEN, res.data.token);
        await storage.set(KEYS.USER, res.data.user);
        await storage.set(KEYS.IS_LOGGED_IN, true);
      }
      return { user: res.data?.user, token: res.data?.token };
    } catch (error: any) {
      return rejectWithValue(error?.response?.data ?? error);
    }
  },
);