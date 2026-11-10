// Customer/src/lib/api/client.ts
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import axios, { AxiosResponse } from 'axios';

import { KEYS } from '../storage';
import type { ClientParams } from './types';
import { processError } from '../feedback/processError';

export const baseURL = 'https://dev.swipeklin.com/api/app/';

const APP_NAME = 'SwipeKlinUser';

const hexEncrypt = (text: string): string => {
  const key = Math.random().toString(36).substring(2, 15);
  const keyHex = Array.from(key)
    .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('');
  const textHex = Array.from(text)
    .map(c => c.charCodeAt(0).toString(16).padStart(2, '0'))
    .join('');
  return keyHex.length.toString(16).padStart(2, '0') + keyHex + textHex;
};

const API_SECRET =
  'YlT701BnG2cU3zQ3JomxMXKbijh3HyqJuracIWGRjGTohDLR6o==';

const buildApiKey = (): string =>
  hexEncrypt(`${Math.floor(Date.now() / 1000)}|${API_SECRET}`);

const withTimeout = <T,>(promise: Promise<T>, timeoutMs: number): Promise<T> => {
  let id: ReturnType<typeof setTimeout>;
  const timeout = new Promise<T>((_, reject) => {
    id = setTimeout(() => {
      const err: any = new Error('Request timed out');
      err.code = 'ETIMEDOUT';
      reject(err);
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(id));
};

const getOneSignalSubscription = async (): Promise<string | null> => {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-onesignal');
    const oneSignal = mod?.OneSignal;
    if (!oneSignal?.User?.pushSubscription?.getIdAsync) return null;
    return await withTimeout<string | null>(
      oneSignal.User.pushSubscription.getIdAsync(),
      1500,
    );
  } catch {
    return null;
  }
};

/**
 * Resolve the current access token.
 *
 * The token is written raw (not JSON-encoded) by every auth flow:
 *   - register/login (this codebase)
 *   - googleLoginAction, appleLoginAction, completeGoogleLogin
 *   - SecureStore fallbacks
 *
 * Some code paths (older imports) wrote it JSON-stringified (a quoted
 * string). To remain tolerant of those, we detect and unwrap quotes here.
 */
const getAccessToken = async (): Promise<string | null> => {
  const raw = await AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
  if (!raw) return null;
  // Raw token: no quotes, no escaping.
  if (!raw.startsWith('"') && !raw.startsWith('{')) return raw;
  // JSON-encoded: unwrap once.
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'string' ? parsed : raw;
  } catch {
    return raw;
  }
};

export const Client = async <T = any>(
  params: ClientParams,
): Promise<AxiosResponse<T>> => {
  const {
    method,
    path,
    fullPath,
    data,
    contentType = 'application/json',
    processError: shouldProcess = true,
    timeoutMs = 30000,
  } = params;

  const token = await getAccessToken();

  const language = (await AsyncStorage.getItem(KEYS.LANGUAGE)) || 'en';
  const subscriptionID = await getOneSignalSubscription();

  const appVersion =
    Application.nativeApplicationVersion ?? Device.osBuildId ?? '1.0.0';

  const headers: Record<string, string> = {
    Accept: 'application/json',
    'Accept-Charset': 'utf-8',
    ApiKey: buildApiKey(),
    ApiVersion: '1.0.0',
    AppVersion: appVersion,
    AppPlatform: Platform.OS,
    AppName: APP_NAME,
    'X-App-Language': language,
    'Content-Type': contentType,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (subscriptionID) headers.AppSubscription = subscriptionID;

  const url = fullPath || `${baseURL}${path}`;

  const requestBody: any = {
    method,
    url,
    headers,
    data: contentType === 'multipart/form-data' ? data : JSON.stringify(data),
    responseType: 'json',
    timeout: timeoutMs,
  };

  try {
    const response = await axios(requestBody);
    return response as AxiosResponse<T>;
  } catch (error: any) {
    const message =
      error?.response?.data?.message ?? error?.message ?? error;

    // Only clear the token if we actually sent one, AND storage still holds
    // that same token (a newer login may have replaced it mid-flight).
    if (message === 'Unauthenticated.' && token) {
      const current = await AsyncStorage.getItem(KEYS.ACCESS_TOKEN);
      if (current === token) {
        // Don't clear here — the reducer/logout path owns that decision.
        // Just surface the error to the caller.
      }
    }

    if (shouldProcess) processError(error);
    throw error;
  }
};