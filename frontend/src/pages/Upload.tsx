import { useTranslation } from "react-i18next";

export default function Upload() {
  const { t } = useTranslation();
  return <h1>{t("upload.title")}</h1>;
}
