import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { loadPreferences, savePreferences } from "@/api/preferences";
import { resolveLanguage, type Language } from "@/api/settings-logic";

import en from "./en.json";
import es from "./es.json";

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, es: { translation: es } },
  lng: resolveLanguage(undefined, getLocales()[0]?.languageCode),
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

void loadPreferences().then(({ language }) => {
  if (language) void i18n.changeLanguage(language);
});

export function setLanguage(language: Language) {
  void i18n.changeLanguage(language);
  void savePreferences({ language });
}

export default i18n;
