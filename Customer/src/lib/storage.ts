// Customer/src/lib/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

export const KEYS = {
  // The old (working) app stores the access token under 'accessToken'.
  // Match it exactly — the backend and any external tooling assumes it.
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER: 'user',
  THEME: 'app_theme_preference',
  LANGUAGE: 'app_language',
  ONBOARDED: 'has_onboarded',
  RECENT_ADDRESSES: 'recent_addresses',

  IS_LOGGED_IN: 'is_logged_in',
  LOGOUT_TIMESTAMP: 'logout_timestamp',

  DEEP_LINK_PROCESSED: 'deep_link_processed',
  DEEP_LINK_TIMESTAMP: 'deep_link_timestamp',
  DEEP_LINK_PENDING: 'deep_link_pending',
  OAUTH_CALLBACK_DATA: 'oauth_callback_data',
} as const;

export const storage = {
  async get<T = string>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw == null) return null;
      // Handle both raw-string writes (token) and JSON writes (user object).
      try {
        return JSON.parse(raw) as T;
      } catch {
        return raw as unknown as T;
      }
    } catch {
      return null;
    }
  },
  async getRaw(key: string): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(key);
    } catch {
      return null;
    }
  },
  async set<T>(key: string, value: T): Promise<void> {
    try {
      const payload =
        typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, payload);
    } catch {}
  },
  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {}
  },
  async clear(): Promise<void> {
    try {
      await AsyncStorage.multiRemove(Object.values(KEYS));
    } catch {}
  },
};