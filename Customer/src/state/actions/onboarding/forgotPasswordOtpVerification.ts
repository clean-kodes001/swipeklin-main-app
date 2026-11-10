// Customer/src/state/actions/onboarding/forgotPasswordOtpVerification.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';

export const forgotPasswordOtpVerification = createAsyncThunk<
  { stage: 'ready_to_reset' },
  { data: { username: string; otp: string; device_name?: string } }
>('user/forgotPasswordOtpVerification', async ({ data }, { rejectWithValue }) => {
  try {
    await Client({
      method: 'POST',
      path: FORGOTPASSWORD,
      data,
      processError: false,
    });
    return { stage: 'ready_to_reset' };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});