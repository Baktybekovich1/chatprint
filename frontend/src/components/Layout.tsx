import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "../auth/UserMenu";

/** Logo mark: two chat bubbles with a fingerprint (transparent PNG from public/). */
export function BrandMark() {
  return <img className="brand-mark" src="/logo-mark.png" alt="" aria-hidden="true" />;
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
