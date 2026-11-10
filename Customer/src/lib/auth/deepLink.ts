// Customer/src/lib/auth/deepLink.ts
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { baseURL } from '../api/client';
import type { User } from '../../domain/models/user';

export interface AuthDeepLinkParams {
  access_token: string;
  refresh_token: string;
  user: User;
}

type Callback = (params: AuthDeepLinkParams) => void;

let pendingCallback: Callback | null = null;

export const getGoogleAuthUrl = (): string =>
  `${baseURL}auth/google-auth?deep_link=${encodeURIComponent(
    Linking.createURL('auth-callback'),
  )}`;

export const googleLoginWeb = (): Promise<User> =>
  new Promise<User>(async (resolve, reject) => { 
    try {
      const redirectUri = Linking.createURL('auth-callback');

      pendingCallback = params => {
        pendingCallback = null;
        resolve(params.user);
      };

     

      const authUrl = `${baseURL}auth/google-auth?deep_link=${encodeURIComponent(
  redirectUri,
)}&app_name=SwipeKlinUser`;

      await WebBrowser.openBrowserAsync(authUrl);

      setTimeout(() => {
        if (pendingCallback) {
          pendingCallback = null;
          reject(new Error('Google sign-in cancelled'));
        }
      }, 60000);
    } catch (error: any) {
      pendingCallback = null;
      reject(new Error(error?.message ?? 'Failed to start Google sign-in'));
    }
  });

/**
 * Parses a deep-link url and, if it's our callback, resolves pending login.
 * Returns true when the url was handled.
 */
export const handleAuthCallbackUrl = (url: string): boolean => {
  if (!url || !url.includes('auth-callback')) return false;

  try {
    const query = url.split('?')[1];
    if (!query) return false;

    const params = new URLSearchParams(query);
    const access = params.get('access_token');
    const refresh = params.get('refresh_token');
    const userRaw = params.get('user');

    if (!access || !refresh || !userRaw) return false;

    const user = JSON.parse(decodeURIComponent(userRaw));

    WebBrowser.dismissBrowser().catch(() => {});

    if (pendingCallback) {
      pendingCallback({ access_token: access, refresh_token: refresh, user });
      return true;
    }

    return true;
  } catch {
    return false;
  }
};