// Cleaner/store/actions/onboarding/appleLogin.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { APPLE_AUTH } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

const persistWithVerify = async (key, value, retries = 2) => {
  for (let i = 0; i <= retries; i++) {
    try {
      await AsyncStorage.setItem(key, value);
      if ((await AsyncStorage.getItem(key)) === value) return true;
    } catch {}
    if (i < retries) await new Promise(r => setTimeout(r, 100 * (i + 1)));
  }
  return false;
};

export const appleLoginAction = createAsyncThunk(
  'user/appleLogin',
  async (arg, { rejectWithValue }) => {
    try {
      if (!arg?.identityToken) {
        // Cancellation, not an error — no toast.
        return rejectWithValue({
          message: 'Apple identityToken is required',
        });
      }

      const response = await Client({
        method: 'POST',
        path: APPLE_AUTH,
        data: {
          id_token: arg.identityToken,
          full_name: arg.fullName ?? null,
          email: arg.email ?? null,
          device_name: 'ios-device',
        },
        processError: false,
      });

      const payload = response?.data ?? {};
      const token = payload?.token;
      const user = payload?.user;

      if (!user) {
        const message = payload?.message ?? 'Apple login returned no user';
        notifyError(message);
        return rejectWithValue({ message });
      }

      if (token) {
        const ok = await persistWithVerify('accessToken', token);
        if (!ok) {
          const message = 'Could not save your session. Try again.';
          notifyError(message);
          return rejectWithValue({ message });
        }
      }
      await persistWithVerify('user', JSON.stringify(user));
      await persistWithVerify('is_logged_in', 'true');

      notifySuccess(payload?.message ?? 'Signed in with Apple.');
      return user;
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Apple login failed';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);