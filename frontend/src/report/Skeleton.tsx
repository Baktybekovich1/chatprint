import { useTranslation } from "react-i18next";

/** Shimmering placeholder shaped like the report (hero, TOC bar, a few cards). */
export default function ReportSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="rp-skel" role="status" aria-busy="true" aria-label={t("common.loading")}>
      <div className="sk sk-hero" />
      <div className="sk sk-toc" />
      <div className="sk-grid">
        <div className="sk sk-card" /><div className="sk sk-card" />
        <div className="sk sk-card" /><div className="sk sk-card" />
      </div>
      <div className="sk sk-wide" />
      <div className="sk sk-wide" />
    </div>
  );
}
