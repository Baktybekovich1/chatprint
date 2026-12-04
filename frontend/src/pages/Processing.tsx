import { useTranslation } from "react-i18next";

export default function Processing() {
  const { t } = useTranslation();
  return <h1>{t("processing.title")}</h1>;
}
