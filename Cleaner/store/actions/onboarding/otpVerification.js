// Cleaner/store/actions/onboarding/otpVerification.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REGISTER, ONBOARDING_STATUS } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

export const otpVerification = createAsyncThunk(
  'user/otpVerification',
  async ({ navigation, data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: REGISTER,
        data: { ...data, registered: true },
        processError: false,
      });

      const payload = response?.data ?? {};
      const token = payload?.token;
      const user = payload?.user;

      // ── Final signup step: token + user were returned ───────────
      if (token && user) {
        await AsyncStorage.setItem('accessToken', token);
        await AsyncStorage.setItem('user', JSON.stringify(user));
        await AsyncStorage.setItem('is_logged_in', 'true');

        // CRITICAL: also fetch onboarding status so the reducer sets it
        // atomically — otherwise RootNavigator routes to Tabs by default
        // and the user never sees step1..step5.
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
          // Non-fatal — RootNavigator falls back to step1 when null.
        }

        notifySuccess(payload?.message ?? 'Email verified successfully.');
        return { user, token, onboardingStatus };
      }

      // ── Intermediate step: advance to create-password ───────────
      if (navigation) {
        navigation.navigate('createpassword', {
          data: { ...data, otp: data?.otp },
        });
      }
      notifySuccess(payload?.message ?? 'Email verified successfully.');
      return payload;
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'OTP verification failed. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);