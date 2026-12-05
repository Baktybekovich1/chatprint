import { useState } from "react";
import { useTranslation } from "react-i18next";
import { currentTheme, setTheme } from "../theme";

export default function ThemeToggle() {
  const { t } = useTranslation();
  const [theme, set] = useState(currentTheme);
  const toggle = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    set(next);
  };
  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={t("common.themeToggle")}>
      {theme === "dark" ? "☾" : "☀"}
    </button>
  );
}
