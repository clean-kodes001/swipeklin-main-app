// Cleaner/store/actions/onboarding/forgotPasswordSendOtp.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

export const forgotPasswordSendOtp = createAsyncThunk(
  'user/forgotPasswordSendOtp',
  async ({ username, device_name }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: FORGOTPASSWORD,
        data: { username, device_name },
        processError: false,
      });

      const payload = response?.data ?? {};
      notifySuccess(payload?.message ?? 'Reset code sent to your email.');
      return payload;
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Could not send reset code. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);