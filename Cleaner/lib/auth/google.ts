// Cleaner/lib/auth/google.ts
import { GOOGLE_AUTH } from '../../config/apis';
import { Client } from '../../config/client';
import { storage, KEYS } from '../storage';

export interface AuthPayload {
  status: 'success';
  token: string;
  user: any;
} 

export const persistAuth = async (payload: AuthPayload): Promise<void> => {
  await storage.set(KEYS.ACCESS_TOKEN, payload.token);
  await storage.set(KEYS.USER, payload.user);
  await storage.set(KEYS.IS_LOGGED_IN, true);
};

export const googleLogin = async (idToken: string): Promise<any> => {
  const { data } = await Client({
    method: 'POST',
    path: GOOGLE_AUTH,
    data: { id_token: idToken },
    processError: false,
  });
  if (!data?.token || !data?.user) throw new Error('Google login failed');
  await persistAuth(data);
  return data.user;
};