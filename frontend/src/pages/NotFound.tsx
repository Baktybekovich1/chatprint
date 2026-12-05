import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <>
      <h1>{t("common.notFound")}</h1>
      <Link to="/">{t("common.toHome")}</Link>
    </>
  );
}
