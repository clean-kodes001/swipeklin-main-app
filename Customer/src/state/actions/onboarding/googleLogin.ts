// Customer/src/state/actions/onboarding/googleLogin.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { googleLogin as googleLoginSvc } from '../../../lib/auth/google';
import { googleLoginWeb } from '../../../lib/auth/deepLink';
import { KEYS } from '../../../lib/storage';
import type { User } from '../../../domain/models/user';

const persistWithVerify = async (
  key: string,
  value: string,
  retries = 2,
): Promise<boolean> => {
  for (let i = 0; i <= retries; i++) {
    try {
      await AsyncStorage.setItem(key, value);
      if ((await AsyncStorage.getItem(key)) === value) return true;
    } catch {}
    if (i < retries) {
      await new Promise(r => setTimeout(r, 100 * (i + 1)));
    }
  }
  return false;
};

export const googleLoginAction = createAsyncThunk<
  User,
  { idToken?: string } | void
>('user/googleLogin', async (arg, { rejectWithValue }) => {
  try {
    if (arg && 'idToken' in arg && arg.idToken) {
      return await googleLoginSvc(arg.idToken);
    }
    return await googleLoginWeb();
  } catch (error: any) {
    return rejectWithValue({ message: error?.message ?? 'Google login failed' });
  }
});

interface CompleteGoogleLoginPayload {
  access_token: string;
  refresh_token?: string;
  user: User;
}

/**
 * Browser-callback flow. The backend already exchanged the Google auth code
 * and minted a Sanctum token, then redirected to `swipeklin://auth-callback`
 * with the token + user in the query string. This thunk persists them and
 * hands the User back to the slice, matching googleLoginAction's contract.
 *
 * Called from AuthWithEmailScreen's deep-link handler — NOT from
 * googleLoginAction, which is the native-SDK / browser-open path.
 */
export const completeGoogleLogin = createAsyncThunk<
  User,
  CompleteGoogleLoginPayload
>('user/completeGoogleLogin', async (payload, { rejectWithValue }) => {
  try {
    const tokenOk = await persistWithVerify(
      KEYS.ACCESS_TOKEN,
      payload.access_token,
    );
    if (!tokenOk) {
      return rejectWithValue({
        message: 'Could not save your session. Try again.',
      });
    }

    await persistWithVerify(KEYS.USER, JSON.stringify(payload.user));
    await persistWithVerify(KEYS.IS_LOGGED_IN, 'true');

    if (payload.refresh_token) {
      await persistWithVerify(KEYS.REFRESH_TOKEN, payload.refresh_token);
    }

    return payload.user;
  } catch (error: any) {
    return rejectWithValue(error?.message ?? 'Google sign-in failed');
  }
});