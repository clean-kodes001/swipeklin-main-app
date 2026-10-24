// src/i18n/index.ts
//
// Expo-compatible i18next bootstrap.
// Deps: i18next, react-i18next, expo-localization,
//       @react-native-async-storage/async-storage
//
// Install:
//   npx expo install expo-localization @react-native-async-storage/async-storage
//   npm install i18next react-i18next
//
// Usage (in App.tsx):
//   const [i18nReady, setI18nReady] = useState(false);
//   useEffect(() => { initI18n().finally(() => setI18nReady(true)); }, []);
//   if (!i18nReady) return null;

import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

import en from './locales/en.json';
import fr from './locales/fr.json';

export const LANGUAGE_KEY = 'app_language';

export type AppLanguage = 'en' | 'fr';
export const SUPPORTED_LANGUAGES: AppLanguage[] = ['en', 'fr'];

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: 'English',
  fr: 'Français',
};

const isSupported = (lang: unknown): lang is AppLanguage =>
  typeof lang === 'string' && (SUPPORTED_LANGUAGES as string[]).includes(lang);

/**
 * Reads the device's preferred language from expo-localization.
 * Falls back to 'en' if the device locale isn't one we support.
 */
export const getDeviceLanguage = (): AppLanguage => {
  const locales = Localization.getLocales();
  for (const l of locales ?? []) {
    const code = (l.languageCode ?? '').toLowerCase();
    if (isSupported(code)) return code;
  }
  return 'en';
};

/**
 * Initialise i18next. Order of precedence:
 *   1. Saved user preference (AsyncStorage)
 *   2. Device locale (expo-localization)
 *   3. Fallback 'en'
 *
 * Safe to call multiple times — repeat calls are no-ops.
 */
export const initI18n = async (): Promise<AppLanguage> => {
  let saved: AppLanguage | null = null;
  try {
    const raw = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (isSupported(raw)) saved = raw;
  } catch {
    // ignore — fall back to device language
  }

  const resolved = saved ?? getDeviceLanguage();

  if (!i18n.isInitialized) {
    await i18n.use(initReactI18next).init({
      resources: {
        en: { translation: en },
        fr: { translation: fr },
      },
      lng: resolved,
      fallbackLng: 'en',
      supportedLngs: SUPPORTED_LANGUAGES,
      // Collapse 'fr-FR' / 'fr-CA' → 'fr' so we don't need per-region files yet.
      load: 'languageOnly',
      interpolation: {
        escapeValue: false, // React already escapes
      },
      returnNull: false,
      // Required for React Native (Hermes) — enables Intl.PluralRules fallback.
      compatibilityJSON: 'v3',
    });
  } else if (saved && i18n.language !== saved) {
    await i18n.changeLanguage(saved);
  }

  return (i18n.language as AppLanguage) ?? 'en';
};

/**
 * Change language at runtime + persist the choice.
 */
export const changeLanguage = async (lang: AppLanguage): Promise<void> => {
  if (!isSupported(lang)) return;
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // ignore — still change language in memory
  }
  await i18n.changeLanguage(lang);
};

/**
 * Read the currently active language.
 */
export const getCurrentLanguage = (): AppLanguage =>
  (i18n.language as AppLanguage) ?? 'en';

/**
 * App-wide wrapper around useTranslation. Screens should import from here
 * (not react-i18next directly) so we can centralise future options such as
 * keyPrefix, RTL, or pluralisation tweaks.
 *
 *   const { t } = useAppTranslation();
 *   <Text>{t('auth.login.title')}</Text>
 */
export const useAppTranslation = () => {
  const { t, i18n: instance } = useTranslation();
  return {
    t,
    i18n: instance,
    language: instance.language as AppLanguage,
  };
};

export default i18n;