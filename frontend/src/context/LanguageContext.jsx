import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { SUPPORTED_LANGUAGES, DEFAULT_LANGUAGE, getLanguage, isSupportedLanguage } from "../services/languages";
import { translate } from "../services/translations";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    try {
      const saved = localStorage.getItem("legalease_language");
      if (saved && isSupportedLanguage(saved)) {
        return saved;
      }
    } catch {
      // ignore localStorage errors
    }
    return DEFAULT_LANGUAGE;
  });

  const setLanguage = useCallback((newLocale) => {
    if (!newLocale) return;
    const resolved = getLanguage(newLocale)?.id || DEFAULT_LANGUAGE;
    setLanguageState(resolved);
    try {
      localStorage.setItem("legalease_language", resolved);
    } catch (e) {
      console.warn("Unable to save language preference:", e);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.documentElement.lang = language.split("-")[0] || "en";
      document.documentElement.setAttribute("data-locale", language);
    }
  }, [language]);

  const t = useCallback(
    (key, params) => {
      return translate(language, key, params);
    },
    [language]
  );

  const currentLanguage = getLanguage(language);

  const value = {
    language,
    setLanguage,
    t,
    supportedLanguages: SUPPORTED_LANGUAGES,
    currentLanguage,
  };

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

export default LanguageContext;
