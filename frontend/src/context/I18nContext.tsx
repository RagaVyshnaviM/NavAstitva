import React, { createContext, useContext, useState, useEffect } from 'react';
import { en } from '../i18n/en';
import { hi } from '../i18n/hi';
import { te } from '../i18n/te';
import { ta } from '../i18n/ta';
import { kn } from '../i18n/kn';
import { mr } from '../i18n/mr';
import { LanguageCode } from '../types';

type TranslationKey = keyof typeof en;

interface I18nContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: TranslationKey | string, fallback?: string) => string;
}

const dictionaries: Record<string, Record<string, string>> = {
  en,
  hi,
  te,
  ta,
  kn,
  mr,
};

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem('navastitva_lang') as LanguageCode;
    return saved || 'en';
  });

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    localStorage.setItem('navastitva_lang', lang);
  };

  const t = (key: TranslationKey, fallback?: string): string => {
    const dict = dictionaries[language] || dictionaries.en;
    return dict[key] || (dictionaries.en as any)[key] || fallback || key;
  };

  return (
    <I18nContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18n must be used within an I18nProvider');
  }
  return context;
};
