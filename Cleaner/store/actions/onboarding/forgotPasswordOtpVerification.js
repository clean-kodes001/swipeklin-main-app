// Cleaner/store/actions/onboarding/forgotPasswordOtpVerification.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

export const forgotPasswordOtpVerification = createAsyncThunk(
  'user/forgotPasswordOtpVerification',
  async ({ navigation, data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: FORGOTPASSWORD,
        data: { ...data, otp_verification: true },
        processError: false,
      });

      if (navigation) {
        navigation.navigate('resetpassword', { data });
      }
      const payload = response?.data ?? {};
      notifySuccess(payload?.message ?? 'Code verified. Set your new password.');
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