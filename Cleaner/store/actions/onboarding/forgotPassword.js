// Cleaner/store/actions/onboarding/forgotPassword.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import { FORGOTPASSWORD } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

export const forgotPassword = createAsyncThunk(
  'user/forgotPassword',
  async ({ navigation, data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: FORGOTPASSWORD,
        data,
        processError: false,
      });

      const payload = response?.data ?? {};
      const isReset = !!data?.otp;

      if (navigation && isReset) {
        navigation.replace('login');
      } else if (navigation) {
        navigation.navigate('forgotpasswordotp', { data });
      }

      notifySuccess(
        payload?.message ??
          (isReset
            ? 'Password reset successfully. Please log in.'
            : 'Reset code sent to your email.'),
      );

      return payload;
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Could not process your request. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);