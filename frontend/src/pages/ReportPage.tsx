import { useTranslation } from "react-i18next";

export default function ReportPage() {
  const { t } = useTranslation();
  return <h1>{t("report.title")}</h1>;
}
