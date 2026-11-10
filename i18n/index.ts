// /i18n/index.ts
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Localization from 'expo-localization';

// ── Customer dictionaries (existing files, not copied) ─────────────────
import enCustomer from '../Customer/src/i18n/locales/en.json';
import frCustomer from '../Customer/src/i18n/locales/fr.json';

// ── Cleaner dictionaries (existing files, not copied) ──────────────────
import enCleaner from '../Cleaner/i18n/en.json';
import frCleaner from '../Cleaner/i18n/fr.json';

export const LANGUAGE_KEY = 'app_language';

export type AppLanguage = 'en' | 'fr';
export const SUPPORTED_LANGUAGES: AppLanguage[] = ['en', 'fr'];

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  en: 'English',
  fr: 'Français',
};

const isSupported = (lang: unknown): lang is AppLanguage =>
  typeof lang === 'string' && (SUPPORTED_LANGUAGES as string[]).includes(lang);

export const getDeviceLanguage = (): AppLanguage => {
  const locales = Localization.getLocales();
  for (const l of locales ?? []) {
    const code = (l.languageCode ?? '').toLowerCase();
    if (isSupported(code)) return code;
  }
  return 'en';
};

/* ─────────────────────────────────────────────────────────────────────
 * Deep-union merge. On conflict, CUSTOMER wins (existing keys keep
 * their customer copy). Cleaner-only keys are added on top.
 * ───────────────────────────────────────────────────────────────────── */
type Dict = Record<string, any>;

const deepMerge = (customer: Dict, cleaner: Dict): Dict => {
  const out: Dict = { ...customer };
  for (const key of Object.keys(cleaner)) {
    const c = out[key];
    const n = cleaner[key];
    const bothPlainObject =
      c &&
      n &&
      typeof c === 'object' &&
      typeof n === 'object' &&
      !Array.isArray(c) &&
      !Array.isArray(n);

    if (bothPlainObject) {
      out[key] = deepMerge(c, n);
    } else if (out[key] === undefined) {
      out[key] = n;
    }
    // else: customer key already exists → customer value wins.
  }
  return out;
};

const en = deepMerge(enCustomer as Dict, enCleaner as Dict);
const fr = deepMerge(frCustomer as Dict, frCleaner as Dict);

/* ─────────────────────────────────────────────────────────────────────
 * Exported merged dictionaries — handy for debugging.
 * ───────────────────────────────────────────────────────────────────── */
export const MERGED_EN = en;
export const MERGED_FR = fr;

/* ─────────────────────────────────────────────────────────────────────
 * i18next bootstrap
 * ───────────────────────────────────────────────────────────────────── */
export const initI18n = async (): Promise<AppLanguage> => {
  let saved: AppLanguage | null = null;
  try {
    const raw = await AsyncStorage.getItem(LANGUAGE_KEY);
    if (isSupported(raw)) saved = raw;
  } catch {
    // ignore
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
      load: 'languageOnly',
      interpolation: { escapeValue: false },
      returnNull: false,
      compatibilityJSON: 'v3',
    });
  } else if (saved && i18n.language !== saved) {
    await i18n.changeLanguage(saved);
  }

  return (i18n.language as AppLanguage) ?? 'en';
};

/* ─────────────────────────────────────────────────────────────────────
 * Runtime language change + backend sync
 * ───────────────────────────────────────────────────────────────────── */
export const changeLanguage = async (lang: AppLanguage): Promise<void> => {
  if (!isSupported(lang)) return;
  try {
    await AsyncStorage.setItem(LANGUAGE_KEY, lang);
  } catch {
    // ignore
  }
  await i18n.changeLanguage(lang);

  // Fire-and-forget — silent if unauthenticated or offline.
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { Client } = require('../Customer/src/lib/api/client');
    Client({
      method: 'POST',
      path: 'language',
      data: { language: lang },
      processError: false,
    }).catch(() => {});
  } catch {
    // ignore
  }
};

export const getCurrentLanguage = (): AppLanguage =>
  (i18n.language as AppLanguage) ?? 'en';

export const useAppTranslation = () => {
  const { t, i18n: instance } = useTranslation();
  return {
    t,
    i18n: instance,
    language: instance.language as AppLanguage,
  };
};

export default i18n;