import { createContext, useContext, useState } from "react";
import { TRANSLATIONS } from "../utils/i18n";

const LanguageContext = createContext({
  language: "en",
  setLanguage: () => {},
  t: TRANSLATIONS.en,
});

export function LanguageProvider({ children }) {
  const [language, setLanguageState] = useState(() => {
    const saved = localStorage.getItem("rqv_lang");
    return saved && TRANSLATIONS[saved] ? saved : "en";
  });

  const setLanguage = (lang) => {
    const next = TRANSLATIONS[lang] ? lang : "en";
    localStorage.setItem("rqv_lang", next);
    setLanguageState(next);
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t: TRANSLATIONS[language] || TRANSLATIONS.en,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
