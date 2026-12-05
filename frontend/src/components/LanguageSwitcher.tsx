import { useCallback, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { LANGUAGES } from "../i18n";
import { useDismiss } from "./useDismiss";

const NAMES: Record<string, string> = { ru: "Русский", en: "English", ky: "Кыргызча" };

/** One compact "RU ▾" control instead of three always-visible buttons. */
export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation();
  const current = (i18n.resolvedLanguage ?? i18n.language ?? "ru").slice(0, 2);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);
  return (
    <div className="lang-switcher" ref={ref}>
      <button
        type="button"
        className="lang-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`${t("common.language")}: ${current.toUpperCase()}`}
        onClick={() => setOpen((o) => !o)}
      >
        {current.toUpperCase()}
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ width: 14, height: 14 }}>
          <path d="M5 8l5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div className="menu-pop" role="group" aria-label={t("common.language")}>
          {LANGUAGES.map((lng) => (
            <button
              key={lng}
              type="button"
              aria-pressed={current === lng}
              onClick={() => { void i18n.changeLanguage(lng); setOpen(false); }}
            >
              {NAMES[lng] ?? lng.toUpperCase()}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
