import { useTranslation } from "react-i18next";

export default function Reports() {
  const { t } = useTranslation();
  return <h1>{t("reports.title")}</h1>;
}
