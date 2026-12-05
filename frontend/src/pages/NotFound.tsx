import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import EmptyState from "../components/EmptyState";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <EmptyState page variant="notfound" title={t("common.notFound")} text={t("errors.notFoundText")}>
      <Link to="/" className="btn btn-primary">{t("common.toHome")}</Link>
    </EmptyState>
  );
}
