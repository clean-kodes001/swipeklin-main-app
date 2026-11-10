// Customer/src/state/actions/onboarding/register.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { REGISTER } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { KEYS } from '../../../lib/storage';
import type { User } from '../../../domain/models/user';

/**
 * The old backend's `register` endpoint is multi-stage:
 *
 *   1. register({ email, device_name })         → sends OTP; returns { registered: false }
 *   2. register({ email, otp, device_name })    → verifies OTP; returns { registered: true }
 *   3. register({ email, otp, password, ... })  → creates user; returns { token, user }
 *
 * Any call that also carries `password` MUST also carry `otp` — the backend
 * consumes the OTP and the password together to mint the token. Sending
 * `{ email, password, first_name, ... }` in one shot (the previous shape)
 * makes the backend store only the email because the stage rules don't
 * match; the `token`/`user` pair is never returned and the app thinks
 * login succeeded when it didn't.
 */
interface RegisterPayload {
  email?: string;
  otp?: string;
  password?: string;
  password_confirmation?: string;
  registered?: boolean;
  referral_code?: string;
  consent?: boolean;
  device_name?: string;
  marketing?: boolean;
}

interface RegisterResult {
  user?: User;
  token?: string;
  stage: 'otp_sent' | 'otp_verified' | 'account_created';
  requires_otp?: boolean;
}

export const register = createAsyncThunk<
  RegisterResult,
  { data: RegisterPayload }
>('user/register', async ({ data }, { rejectWithValue }) => {
  try {
    // Explicit stage classification on the CALLER side keeps the wire
    // payload free of app-only flags (registered/marketing).
    const isAccountCreation = Boolean(data.otp && data.password);

    const wire: Record<string, any> = {
      email: data.email,
      device_name: data.device_name,
    };
    if (data.otp) wire.otp = data.otp;
    if (data.password) wire.password = data.password;
    if (data.password_confirmation)
      wire.password_confirmation = data.password_confirmation;
    if (data.referral_code) wire.referral_code = data.referral_code;
    if (data.consent !== undefined) wire.consent = data.consent;

    // The old backend uses `registered: true` on the OTP-verify step to
    // distinguish existing users from new ones. Preserve that contract.
    if (data.registered !== undefined) wire.registered = data.registered;
    else if (data.otp && !data.password) wire.registered = true;

    const res = await Client<{
      token?: string;
      user?: User;
      message?: string;
      registered?: boolean;
    }>({
      method: 'POST',
      path: REGISTER,
      data: wire,
      processError: false,
    });

    // Account-creation success: token + user
    if (res.data?.token && res.data?.user) {
      await AsyncStorage.setItem(KEYS.ACCESS_TOKEN, res.data.token);
      await AsyncStorage.setItem(KEYS.USER, JSON.stringify(res.data.user));
      await AsyncStorage.setItem(KEYS.IS_LOGGED_IN, 'true');
      return {
        user: res.data.user,
        token: res.data.token,
        stage: 'account_created',
      };
    }

    // OTP-verify success (no token yet)
    if (isAccountCreation) {
      // Should never hit — account creation must return token+user.
      return rejectWithValue({
        message: 'Account creation did not return a session.',
      });
    }
    if (data.otp) {
      return { stage: 'otp_verified' };
    }

    // Email-only: OTP was sent
    return { stage: 'otp_sent', requires_otp: true };
  } catch (error: any) {
    return rejectWithValue(error?.response?.data ?? error);
  }
});