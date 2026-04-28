import { createContext, useContext, useState, useEffect } from 'react';
import translations from './i18n';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('enssm_lang') || 'en');

  useEffect(() => {
    // Apply direction on first load
    const saved = localStorage.getItem('enssm_lang') || 'en';
    document.documentElement.dir  = saved === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = saved;
  }, []);

  function switchLang(l) {
    setLang(l);
    localStorage.setItem('enssm_lang', l);
    document.documentElement.dir  = l === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = l;
  }

  function t(key) {
    return translations[lang]?.[key] || translations['en']?.[key] || key;
  }

  return (
    <LangContext.Provider value={{ lang, switchLang, t }}>
      {children}
    </LangContext.Provider>
  );
}

export const useLang = () => useContext(LangContext);
