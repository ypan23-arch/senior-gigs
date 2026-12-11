"use client";
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import { translate, type Language } from "./translations";
import { transitionView } from "./viewTransition";
const Context = createContext({
  language: "zh" as Language,
  setLanguage: (language: Language) => {
    void language;
  },
});
export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, updateLanguage] = useState<Language>("zh");
  const [warning, setWarning] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem("senior-gigs.language") === "en")
        updateLanguage("en");
    } catch {
      /* Session preference remains available. */
    }
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title =
      language === "zh"
        ? "Senior Gigs · 让工作，适合生活"
        : "Senior Gigs · Work that fits your life";
  }, [language]);
  const setLanguage = (value: Language) => {
    transitionView(() => {
      updateLanguage(value);
      try {
        localStorage.setItem("senior-gigs.language", value);
        setWarning(false);
      } catch {
        setWarning(true);
      }
    }, "language");
  };
  return (
    <Context.Provider value={{ language, setLanguage }}>
      {warning && (
        <p role="status" className="storageWarning">
          {language === "zh"
            ? "语言仅在本次使用中生效，浏览器未能保存。"
            : "Language changed for this session. Your browser could not save it."}
        </p>
      )}
      {children}
    </Context.Provider>
  );
}
export function useI18n() {
  const context = useContext(Context);
  // Translate presentation strings only; data, form values and IDs stay unchanged.
  const t = <T,>(value: T): T =>
    (typeof value === "string"
      ? translate(value, context.language)
      : value) as T;
  return { ...context, t };
}
export function LanguageToggle() {
  const { language, setLanguage } = useI18n();
  return (
    <button
      type="button"
      className="languageToggle secondary"
      lang={language === "zh" ? "en" : "zh-CN"}
      aria-label={language === "zh" ? "Switch to English" : "切换为中文"}
      onClick={() => setLanguage(language === "zh" ? "en" : "zh")}
    >
      {language === "zh" ? "English" : "中文"}
    </button>
  );
}
