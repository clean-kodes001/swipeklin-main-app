// Customer/src/state/actions/onboarding/forgotPassword.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface ForgotPayload {
  username: string;
  device_name?: string;
  otp?: string;
  password?: string;
  password_confirmation?: string;
}

export const forgotPassword = createAsyncThunk<
  { stage: 'otp_sent' | 'password_reset'; message?: string },
  { data: ForgotPayload }
>('user/forgotPassword', async ({ data }, { rejectWithValue }) => {
  try {
    const res = await Client<{ message?: string }>({
      method: 'POST',
      path: FORGOTPASSWORD,
      data,
      processError: false,
    });
    const message = res.data?.message ?? '';
    if (message === 'Password reset was successful!' || /success/i.test(message)) {
      return { stage: 'password_reset', message };
    }
    return { stage: 'otp_sent', message };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});