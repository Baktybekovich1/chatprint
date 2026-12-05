import { useTranslation } from "react-i18next";

const SECTIONS = ["signin", "upload", "stored", "sharing", "nothird", "cookies", "contact"] as const;

export default function Privacy() {
  const { t } = useTranslation();
  return (
    <article className="privacy-page">
      <h1>{t("privacy.title")}</h1>
      <p className="muted">{t("privacy.updated")}</p>
      <p>{t("privacy.intro")}</p>
      {SECTIONS.map((k) => (
        <section key={k}>
          <h2>{t(`privacy.${k}.h`)}</h2>
          <p>{t(`privacy.${k}.p`)}</p>
        </section>
      ))}
    </article>
  );
}
