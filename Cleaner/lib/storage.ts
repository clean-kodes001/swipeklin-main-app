// Cleaner/lib/storage.ts
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Storage keys — the single source of truth. Both lib/auth/* and
 * store/actions/* rely on these EXACT strings, so changing a value here
 * changes it everywhere.
 */
export const KEYS = {
  ACCESS_TOKEN: 'accessToken',
  REFRESH_TOKEN: 'refreshToken',
  USER: 'user',
  IS_LOGGED_IN: 'is_logged_in',
  LANGUAGE: 'app_language',
  DEEP_LINK_PROCESSED: 'deep_link_processed',
  DEEP_LINK_TIMESTAMP: 'deep_link_timestamp',
  LOGOUT_TIMESTAMP: 'logout_timestamp',
  THEME_MODE: 'app_theme_mode',
  ONBOARD_SEEN: 'cleaner.onboard_seen',
} as const;

type StorageKey = (typeof KEYS)[keyof typeof KEYS];

/**
 * Thin typed wrapper around AsyncStorage. Values are serialised as JSON so
 * numbers/booleans/objects round-trip correctly. Callers that pass strings
 * get strings back — a legacy compatibility layer for existing call sites.
 */
export const storage = {
  async set(key: string, value: unknown): Promise<void> {
    try {
      const serialized = typeof value === 'string' ? value : JSON.stringify(value);
      await AsyncStorage.setItem(key, serialized);
    } catch {}
  },

  async get<T = string>(key: string): Promise<T | null> {
    try {
      const raw = await AsyncStorage.getItem(key);
      if (raw === null) return null;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return raw as unknown as T;
      }
    } catch {
      return null;
    }
  },

  async remove(key: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(key);
    } catch {}
  },

  async clearAuth(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        KEYS.ACCESS_TOKEN,
        KEYS.REFRESH_TOKEN,
        KEYS.USER,
        KEYS.IS_LOGGED_IN,
      ]);
    } catch {}
  },
};

export type { StorageKey };
export default storage;