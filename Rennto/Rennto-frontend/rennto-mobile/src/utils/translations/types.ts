import type { english } from './english';

export type TranslationKey = keyof typeof english;
export type TranslationDictionary = Record<TranslationKey, string>;
export type TranslationParams = Record<string, string | number>;
