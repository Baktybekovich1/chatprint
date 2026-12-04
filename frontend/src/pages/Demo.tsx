import { useTranslation } from "react-i18next";

export default function Demo() {
  const { t } = useTranslation();
  return <h1>{t("report.title")}</h1>;
}
