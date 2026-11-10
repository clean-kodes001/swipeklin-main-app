// /Customer/src/state/actions/onboarding/login.ts
import { createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LOGIN } from '../../../lib/api/endpoints';
import { Client } from '../../../lib/api/client';
import { KEYS } from '../../../lib/storage';
import type { User } from '../../../domain/models/user';

interface LoginPayload {
  username: string;
  password: string;
  device_name?: string;
}

interface GoogleCallbackPayload {
  access_token: string;
  refresh_token?: string;
  user: User;
}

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
      await new Promise((r) => setTimeout(r, 100 * (i + 1)));
    }
  }
  return false;
};

/**
 * Normalize whichever user object the backend returns into a `User`.
 * Handles both:
 *   - { user: {...} }        ← classic Laravel shape
 *   - { customer: {...} }    ← Stripe-style shape from your API
 *   - bare user object       ← some endpoints
 */
const extractUser = (body: any): User | null => {
  if (!body) return null;
  const candidate =
    body.user ??
    body.customer ??
    body.data?.user ??
    body.data?.customer ??
    body.clean?.user ??
    body.data ??
    null;

  if (!candidate) return null;
  if (typeof candidate !== 'object') return null;
  return candidate as User;
};

const persistSession = async (
  token: string,
  user: User,
): Promise<{ ok: true } | { ok: false; message: string }> => {
  const tokenOk = await persistWithVerify(KEYS.ACCESS_TOKEN, token);
  if (!tokenOk) {
    return { ok: false, message: 'Could not save your session. Try again.' };
  }
  await persistWithVerify(KEYS.USER, JSON.stringify(user));
  await persistWithVerify(KEYS.IS_LOGGED_IN, 'true');
  return { ok: true };
};

export const login = createAsyncThunk<
  { user: User; token: string },
  { data: LoginPayload }
>('user/login', async ({ data }, { rejectWithValue }) => {
  try {
    const res = await Client<any>({
      method: 'POST',
      path: LOGIN, 
      data,
      processError: false,
    });

    console.log('[🔍 login] raw response', res.data);

    if (!res.data?.token) {
      return rejectWithValue({ message: 'Login failed — no token in response' });
    }

    const user = extractUser(res.data);
    if (!user) {
      console.warn('[🔍 login] no user/customer in response:', res.data);
      return rejectWithValue({ message: 'Login failed — no user in response' });
    }

    // Fill role from role_id if missing
    const userAny: any = { ...user };
    if (!userAny.role && userAny.role_id != null) {
      userAny.role = Number(userAny.role_id) === 2 ? 'cleaner' : 'customer';
    }
    if (userAny.role_id == null && userAny.role) {
      userAny.role_id = userAny.role === 'cleaner' ? 2 : 1;
    }

    const persisted = await persistSession(res.data.token, userAny);
    if (!persisted.ok) {
      return rejectWithValue({ message: persisted.message });
    }

    return { user: userAny, token: res.data.token };
  } catch (error: any) {
    console.warn('[🔍 login] error', error?.response?.data ?? error);
    return rejectWithValue(error?.response?.data ?? error);
  }
});

/**
 * Google browser flow: the deep-link handler parses the URL, then dispatches
 * this thunk with the already-decoded params. No network call.
 */
export const googleLoginWeb = createAsyncThunk<
  { user: User; token: string },
  GoogleCallbackPayload
>('user/googleLoginWeb', async (params, { rejectWithValue }) => {
  try {
    const persisted = await persistSession(params.access_token, params.user);
    if (!persisted.ok) {
      return rejectWithValue({ message: persisted.message });
    }
    if (params.refresh_token) {
      await persistWithVerify(KEYS.REFRESH_TOKEN, params.refresh_token);
    }
    return { user: params.user, token: params.access_token };
  } catch (error: any) {
    return rejectWithValue(error?.message ?? 'Google sign-in failed');
  }
});