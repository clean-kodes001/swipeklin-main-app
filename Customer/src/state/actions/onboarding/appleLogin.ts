// Customer/src/state/actions/onboarding/appleLogin.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { appleLogin } from '../../../lib/auth/apple';
import { KEYS } from '../../../lib/storage';
import type { User } from '../../../domain/models/user';

const persistWithVerify = async (
  key: string,
  value: string,
  retries = 2,
): Promise<boolean> => {
  if (typeof key !== 'string' || !key) return false;
  if (typeof value !== 'string') return false;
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

export interface AppleLoginArgs {
  identityToken: string;
  /**
   * Apple only returns the name on the FIRST authorization. On subsequent
   * logins fullName is null, so the backend relies on the stored record.
   */
  fullName?: string;
  email?: string;
}

export const appleLoginAction = createAsyncThunk<
  User,
  AppleLoginArgs | void
>('user/appleLogin', async (arg, { rejectWithValue }) => {
  try {
    const result = await appleLogin(arg ?? undefined);

    // result may be either { user, token } or just User depending on
    // how lib/auth/apple is wired. Support both.
    const user: User = (result as any)?.user ?? (result as any);
    const token: string | undefined = (result as any)?.token;

    if (!user) {
      return rejectWithValue({ message: 'Apple login returned no user' });
    }

    if (token) {
      const ok = await persistWithVerify(KEYS.ACCESS_TOKEN, token);
      if (!ok) {
        return rejectWithValue({
          message: 'Could not save your session. Try again.',
        });
      }
    }

    await persistWithVerify(KEYS.USER, JSON.stringify(user));
    await persistWithVerify(KEYS.IS_LOGGED_IN, 'true');

    return user;
  } catch (error: any) {
    return rejectWithValue({ message: error?.message ?? 'Apple login failed' });
  }
});