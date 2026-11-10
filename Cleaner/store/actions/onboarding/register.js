// Cleaner/store/actions/onboarding/register.js
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REGISTER, ONBOARDING_STATUS } from '../../../config/apis';
import { Client } from '../../../config/client';
import { notifySuccess, notifyError } from '../../../utils/notify';

/**
 * Multi-step register thunk.
 *
 *   Step 1 — SignupEmail:      { email, marketing, device_name }           → sends OTP
 *   Step 2 — VerifyOtp:        { email, otp, registered: true, ... }      → verifies OTP
 *   Step 3 — CreatePassword:   { email, otp, password, password_confirmation, device_name }
 *
 * On the FINAL step (password present) the backend returns { token, user }.
 * We persist the session AND immediately fetch `onboarding-status` so the
 * `userSlice` reducer can set BOTH `user` and `onboardingStatus` in the same
 * dispatch — otherwise `RootNavigator.initialRouteName` evaluates with
 * `onboardingStatus === null`, falls back to `'Tabs'`, and new signups skip
 * the entire onboarding flow (step1–step5).
 */
export const register = createAsyncThunk(
  'user/register',
  async ({ data }, { rejectWithValue }) => {
    try {
      const response = await Client({
        method: 'POST',
        path: REGISTER,
        data,
        processError: false,
      });

      const payload = response?.data ?? {};
      const token = payload?.token;
      const user = payload?.user;

      // ── Final signup step ────────────────────────────────
      if (token && user) {
        await AsyncStorage.setItem('accessToken', token);
        await AsyncStorage.setItem('user', JSON.stringify(user));
        await AsyncStorage.setItem('is_logged_in', 'true');

        // Fetch onboarding status NOW so the auth gate can route correctly
        // on the very first MainStack render.
        let onboardingStatus = null;
        try {
          const statusRes = await Client({
            method: 'GET',
            path: ONBOARDING_STATUS,
            processError: false,
          });
          onboardingStatus = statusRes?.data ?? null;
          // Mirror into storage so cold-start restore doesn't need a round-trip.
          if (onboardingStatus) {
            await AsyncStorage.setItem(
              'onboardingStatus',
              JSON.stringify(onboardingStatus),
            );
          }
        } catch {
          // Non-fatal — RootNavigator will fall back to `step1` when null,
          // and `getOnboardingStatus()` will refresh once screens mount.
        }

        notifySuccess(payload?.message ?? 'Account created successfully!');
        return { ...payload, token, user, onboardingStatus };
      }

      // ── Intermediate steps ───────────────────────────────
      const message =
        payload?.message ??
        (data?.otp
          ? 'OTP verified successfully.'
          : 'Verification code sent to your email.');
      notifySuccess(message);
      return { ...payload, token, user };
    } catch (error) {
      const message =
        error?.response?.data?.message ??
        error?.message ??
        'Registration failed. Please try again.';
      notifyError(message);
      return rejectWithValue({ message });
    }
  },
);