import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMe } from "./useMe";

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const me = useMe();
  const location = useLocation();
  if (me.isPending) {
    return <div className="spinner" role="status" aria-label={t("common.loading")}>{t("common.loading")}</div>;
  }
  if (!me.data) {
    return <Navigate to="/" state={{ from: location.pathname, login: true }} replace />;
  }
  return <>{children}</>;
}
