import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import ru from "./locales/ru.json";
import en from "./locales/en.json";
import ky from "./locales/ky.json";

export const LANGUAGES = ["ru", "en", "ky"] as const;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      ru: { translation: ru },
      en: { translation: en },
      ky: { translation: ky },
    },
    supportedLngs: [...LANGUAGES],
    nonExplicitSupportedLngs: true,
    fallbackLng: "ru",
    interpolation: { escapeValue: false },
    detection: { order: ["localStorage", "navigator"], caches: ["localStorage"] },
  });

/** Keep <html lang> and the tab title in step with the active language. */
function syncDocument() {
  const lng = (i18n.resolvedLanguage ?? i18n.language ?? "ru").split("-")[0];
  document.documentElement.lang = lng;
  document.title = i18n.t("common.appTitle");
}
i18n.on("initialized", syncDocument);
i18n.on("languageChanged", syncDocument);
syncDocument();

export default i18n;
