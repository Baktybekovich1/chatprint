import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "../auth/UserMenu";

/** Logo mark: two overlapping rings in the participant colours. */
export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="12" cy="16" r="9" fill="none" stroke="var(--p1)" strokeWidth="4" />
      <circle cx="20" cy="16" r="9" fill="none" stroke="var(--p2)" strokeWidth="4" style={{ mixBlendMode: "normal" }} opacity="0.9" />
    </svg>
  );
}

export default function Layout() {
  const { t } = useTranslation();
  return (
    <>
      <header className="app-header">
        <Link to="/" className="brand" aria-label={t("common.appName")}>
          <BrandMark />
          <span className="brand-word">{t("common.appName")}</span>
        </Link>
        <div className="tools">
          <LanguageSwitcher />
          <ThemeToggle />
          <UserMenu />
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <Link to="/privacy">{t("privacy.footerLink")}</Link>
      </footer>
    </>
  );
}
