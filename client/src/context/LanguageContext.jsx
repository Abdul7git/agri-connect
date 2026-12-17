import React, { createContext, useContext, useState, useEffect } from 'react';
import en from '../i18n/en.json';
import te from '../i18n/te.json';
import hi from '../i18n/hi.json';
import masterHi from '../i18n/master_hi.json';
import { apiRequest, getToken } from '../utils/api';

const LanguageContext = createContext();

const DICTIONARIES = { en, te, hi };

export function LanguageProvider({ children }) {
  // Default to Telugu ('te') for farmer-first experience; supports Telugu, English, Hindi
  const [lang, setLangState] = useState(() => localStorage.getItem('agriconnect_lang') || 'te');

  useEffect(() => {
    localStorage.setItem('agriconnect_lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = async (nextLang) => {
    const normalized = ['en', 'te', 'hi'].includes(nextLang) ? nextLang : 'te';
    setLangState(normalized);
    if (getToken() && (normalized === 'en' || normalized === 'te')) {
      try {
        await apiRequest('/auth/language', { method: 'PATCH', body: { language: normalized } });
      } catch {
        // ignore offline toggle error
      }
    }
  };

  const t = (path, fallback = '') => {
    const parts = path.split('.');
    let node = DICTIONARIES[lang];
    for (const p of parts) {
      if (!node || typeof node !== 'object') {
        // fallback to English dictionary before returning path
        let enNode = DICTIONARIES.en;
        for (const ep of parts) {
          if (!enNode || typeof enNode !== 'object') return fallback || path;
          enNode = enNode[ep];
        }
        return enNode || fallback || path;
      }
      node = node[p];
    }
    if (!node && lang !== 'en') {
      let enNode = DICTIONARIES.en;
      for (const ep of parts) {
        if (!enNode || typeof enNode !== 'object') return fallback || path;
        enNode = enNode[ep];
      }
      return enNode || fallback || path;
    }
    return node || fallback || path;
  };

  const pick = (enText, teText, hiText = null) => {
    if (lang === 'hi') return hiText || enText || teText;
    if (lang === 'en') return enText || teText;
    return teText || enText;
  };

  const pickName = (enText, teText, hiText = null) => {
    if (lang === 'hi') return hiText || (enText && masterHi[enText]) || enText || teText || '';
    if (lang === 'en') return enText || teText || '';
    return teText || enText || '';
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, pick, pickName }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
