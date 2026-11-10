// Customer/src/lib/auth/google.ts
import { Client } from '../api/client';
import { GOOGLE_AUTH } from '../api/endpoints';
import { storage, KEYS } from '../storage';
import type { User } from '../../domain/models/user';

// Matches login() response: { status: 'success', token, user }
export interface AuthPayload {
  status: 'success';
  token: string;
  user: User;
}

export const persistAuth = async (payload: AuthPayload): Promise<void> => {
  await storage.set(KEYS.ACCESS_TOKEN, payload.token);
  await storage.set(KEYS.USER, payload.user);
  await storage.set(KEYS.IS_LOGGED_IN, true);
};

export const googleLogin = async (idToken: string): Promise<User> => {
  const { data } = await Client<AuthPayload>({
    method: 'POST',
    path: GOOGLE_AUTH,
    data: { id_token: idToken },
    processError: false,
  });

  if (!data?.token || !data?.user) {
    throw new Error('Google login failed');
  }

  await persistAuth(data);
  return data.user;
};