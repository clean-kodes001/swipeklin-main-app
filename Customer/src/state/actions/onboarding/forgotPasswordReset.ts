// Customer/src/state/actions/onboarding/forgotPasswordReset.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

interface Args {
  username: string;
  otp: string;
  password: string;
  password_confirmation: string;
  device_name?: string;
}

export const forgotPasswordReset = createAsyncThunk<
  { ok: boolean; message?: string },
  Args
>('user/forgotPasswordReset', async (args, { rejectWithValue }) => {
  try {
    const res = await Client<{ message?: string }>({
      method: 'POST',
      path: FORGOTPASSWORD,
      data: args,
      processError: false,
    });
    return { ok: true, message: res.data?.message };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});