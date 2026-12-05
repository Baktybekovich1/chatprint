import { Link, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "./LanguageSwitcher";
import ThemeToggle from "./ThemeToggle";
import UserMenu from "../auth/UserMenu";

export default function Layout() {
  const { t } = useTranslation();
  return (
    <>
      <header className="app-header">
        <Link to="/" className="brand">{t("common.appName")}</Link>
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
