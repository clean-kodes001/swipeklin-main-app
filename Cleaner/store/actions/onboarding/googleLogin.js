// Cleaner/store/actions/onboarding/googleLogin.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GOOGLE_AUTH, ONBOARDING_STATUS } from '../../../config/apis';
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

const fetchOnboardingStatus = async () => {
  let onboardingStatus = null;
  try {
    const statusRes = await Client({
      method: 'GET',
      path: ONBOARDING_STATUS,
      processError: false,
    });
    onboardingStatus = statusRes?.data ?? null;
    if (onboardingStatus) {
      await AsyncStorage.setItem(
        'onboardingStatus',
        JSON.stringify(onboardingStatus),
      );
    }
  } catch {
    // Non-fatal — RootNavigator will refetch in the background.
  }
  return onboardingStatus;
};

export const googleLoginAction = createAsyncThunk(
  'user/googleLogin',
  async (arg, { rejectWithValue }) => {
    try {
      const idToken = arg?.idToken;
      if (!idToken) {
        // Not an error — user cancelled the sheet. No toast.
        return rejectWithValue({ message: 'Google sign-in cancelled' });
      }

      const response = await Client({
        method: 'POST',
        path: GOOGLE_AUTH,
        data: { id_token: idToken },
        processError: false,
      });

      const payload = response?.data ?? {};
      const token = payload?.token;
      const user = payload?.user;

      if (!token || !user) {
        const message = payload?.message ?? 'Google login failed';
        notifyError(message);
        return rejectWithValue({ message });
      }

      await persistWithVerify('accessToken', token);
      await persistWithVerify('user', JSON.stringify(user));
      await persistWithVerify('is_logged_in', 'true');

      // Fetch onboarding status atomically so the auth gate can route to
      // the correct MainStack screen on the very first render.
      const onboardingStatus = await fetchOnboardingStatus();

      notifySuccess(payload?.message ?? 'Signed in with Google.');
      return { user, token, onboardingStatus };
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Google login failed';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);

export const completeGoogleLogin = createAsyncThunk(
  'user/completeGoogleLogin',
  async ({ access_token, refresh_token, user }, { rejectWithValue }) => {
    try {
      if (!user) {
        const message = 'Google login returned no user';
        notifyError(message);
        return rejectWithValue({ message });
      }

      if (access_token) {
        const ok = await persistWithVerify('accessToken', access_token);
        if (!ok) {
          const message = 'Could not save your session. Try again.';
          notifyError(message);
          return rejectWithValue({ message });
        }
      }
      await persistWithVerify('user', JSON.stringify(user));
      await persistWithVerify('is_logged_in', 'true');
      if (refresh_token) {
        await persistWithVerify('refreshToken', refresh_token);
      }

      // Fetch onboarding status so RootNavigator's `initialRouteName` is
      // correct on the very first MainStack mount (dashboard vs step1..5).
      const onboardingStatus = await fetchOnboardingStatus();

      notifySuccess('Signed in with Google.');
      return { user, onboardingStatus };
    } catch (error) {
      const message = error?.message ?? 'Google sign-in failed';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);