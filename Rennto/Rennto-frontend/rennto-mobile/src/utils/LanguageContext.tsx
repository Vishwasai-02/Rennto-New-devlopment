import React, { createContext, useContext, ReactNode, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { safeSetItem } from '../services/storage/asyncStorageSafe';
import { translations } from './translations';
import type { TranslationKey, TranslationDictionary, TranslationParams } from './translations/types';

export type { TranslationKey, TranslationDictionary, TranslationParams };

export const LANGUAGE_STORAGE_KEY = '@rennto_language';
export const DEFAULT_LANGUAGE_CODE = 'en';

export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు' },
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी' },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்' },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ' },
];

const SUPPORTED_LANGUAGE_CODES = new Set(SUPPORTED_LANGUAGES.map((lang) => lang.code));

let activeLanguageCode: string = DEFAULT_LANGUAGE_CODE;

export function normalizeLanguageCode(code?: string | null): string {
  if (!code) return DEFAULT_LANGUAGE_CODE;
  const trimmed = code.trim().toLowerCase();
  if (SUPPORTED_LANGUAGE_CODES.has(trimmed)) {
    return trimmed;
  }
  return DEFAULT_LANGUAGE_CODE;
}

export function getActiveLanguage(): string {
  return activeLanguageCode;
}

function interpolateParams(text: string, params?: TranslationParams): string {
  if (!params) return text;
  return Object.entries(params).reduce((acc, [paramKey, paramValue]) => {
    return acc.replace(new RegExp(`\\{\\{\\s*${paramKey}\\s*\\}\\}`, 'g'), String(paramValue));
  }, text);
}

export function translateForLanguage(
  langCode: string,
  key: string,
  params?: TranslationParams
): string {
  if (!key) return '';
  const normalizedLang = normalizeLanguageCode(langCode);
  const langDict = translations[normalizedLang] || translations.en;

  // 1. Direct match in selected language
  if (langDict[key]) return interpolateParams(langDict[key], params);

  // 2. Normalized snake_case match in selected language (e.g. "Total Income" -> "total_income")
  const normalized = key.toLowerCase().trim().replace(/[\s-]+/g, '_');
  if (langDict[normalized]) return interpolateParams(langDict[normalized], params);

  // 3. Fallback direct match in English
  if (translations.en && translations.en[key]) {
    if (__DEV__ && normalizedLang !== 'en') {
      console.warn(`[i18n] Missing "${key}" translation for "${normalizedLang}"`);
    }
    return interpolateParams(translations.en[key], params);
  }

  // 4. Fallback normalized snake_case match in English
  if (translations.en && translations.en[normalized]) {
    if (__DEV__ && normalizedLang !== 'en') {
      console.warn(`[i18n] Missing "${normalized}" translation for "${normalizedLang}"`);
    }
    return interpolateParams(translations.en[normalized], params);
  }

  return interpolateParams(key, params);
}

export function translateText(key: string, params?: TranslationParams): string {
  return translateForLanguage(activeLanguageCode, key, params);
}

export async function getSavedLanguage(): Promise<string> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (!saved) return DEFAULT_LANGUAGE_CODE;
    const normalized = normalizeLanguageCode(saved);
    if (saved === 'es' || normalized !== saved) {
      await safeSetItem(LANGUAGE_STORAGE_KEY, normalized, { optional: true });
    }
    activeLanguageCode = normalized;
    return normalized;
  } catch {
    return DEFAULT_LANGUAGE_CODE;
  }
}

export type LanguageContextType = {
  language: string;
  setLanguage: (code: string) => Promise<void>;
  languages: LanguageOption[];
  t: (key: string, params?: TranslationParams) => string;
};

export const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANGUAGE_CODE,
  setLanguage: async () => {},
  languages: SUPPORTED_LANGUAGES,
  t: (key: string, params?: TranslationParams) => translateForLanguage(DEFAULT_LANGUAGE_CODE, key, params),
});

export const LanguageProvider = ({
  children,
  initialLanguage,
}: {
  children: ReactNode;
  initialLanguage?: string;
}) => {
  const [language, setLanguageState] = useState<string>(() => {
    const initial = normalizeLanguageCode(initialLanguage);
    activeLanguageCode = initial;
    return initial;
  });

  useEffect(() => {
    let mounted = true;
    getSavedLanguage().then((saved) => {
      if (mounted && saved) {
        activeLanguageCode = saved;
        setLanguageState(saved);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (code: string) => {
    const normalized = normalizeLanguageCode(code);
    activeLanguageCode = normalized;
    setLanguageState(normalized);
    try {
      await safeSetItem(LANGUAGE_STORAGE_KEY, normalized, { optional: true });
    } catch {
      // Ignore write errors
    }
  }, []);

  const t = useCallback(
    (key: string, params?: TranslationParams): string =>
      translateForLanguage(language, key, params),
    [language]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, languages: SUPPORTED_LANGUAGES, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => useContext(LanguageContext);

export { translations };
export default LanguageContext;
