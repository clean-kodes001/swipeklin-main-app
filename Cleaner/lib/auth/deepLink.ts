// Cleaner/lib/auth/deepLink.ts
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { baseURL } from '../../config/client';

export interface AuthDeepLinkParams {
  access_token: string;
  refresh_token: string;
  user: any;
}

type Callback = (params: AuthDeepLinkParams) => void;
let pendingCallback: Callback | null = null;

/**
 * Build the Google OAuth URL the app should open in the browser.
 * The `app_name=SwipeKlinCleaner` param tells the backend which deep-link
 * scheme to use when it redirects back after sign-in.
 */
export const getGoogleAuthUrl = (): string =>
  `${baseURL}auth/google-auth?deep_link=${encodeURIComponent(
    Linking.createURL('auth-callback'),
  )}&app_name=SwipeKlinCleaner`;

/**
 * Opens the Google sign-in web flow. Resolves with the user object once the
 * deep-link callback is handled by App.tsx (`completeGoogleLogin` thunk).
 * Rejects after 60s if nothing came back.
 */
export const googleLoginWeb = (): Promise<any> =>
  new Promise<any>(async (resolve, reject) => {
    try {
      const redirectUri = Linking.createURL('auth-callback');
      pendingCallback = params => {
        pendingCallback = null;
        resolve(params.user);
      };
      const authUrl = `${baseURL}auth/google-auth?deep_link=${encodeURIComponent(
        redirectUri,
      )}&app_name=SwipeKlinCleaner`;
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
 * Parse an incoming deep-link url. If it's our auth-callback, resolve the
 * pending promise and dismiss the browser.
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