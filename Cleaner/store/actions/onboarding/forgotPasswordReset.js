// Cleaner/store/actions/onboarding/forgotPasswordReset.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

export const forgotPasswordReset = createAsyncThunk(
  'user/forgotPasswordReset',
  async (
    { username, otp, password, password_confirmation, device_name },
    { rejectWithValue },
  ) => {
    try {
      const response = await Client({
        method: 'POST',
        path: FORGOTPASSWORD,
        data: { username, otp, password, password_confirmation, device_name },
        processError: false,
      });

      const payload = response?.data ?? {};
      notifySuccess(payload?.message ?? 'Password reset successfully.');
      return payload;
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Invalid or expired code. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);