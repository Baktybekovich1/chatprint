import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { isClientError } from "../api/client";
import { usePublicReport } from "../api/hooks";
import EmptyState from "../components/EmptyState";
import ReportSkeleton from "../report/Skeleton";
import ReportView from "../report/ReportView";

export default function PublicReport() {
  const { t } = useTranslation();
  const { token } = useParams();
  const { data, error, refetch } = usePublicReport(token);
  // Public reports must not be indexed by search engines.
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
  const cta = <Link className="btn btn-primary" to="/">{t("share.cta")}</Link>;

  if (error) {
    const gone = isClientError(error);
    return (
      <EmptyState
        page
        variant={gone ? "unavailable" : "error"}
        role="alert"
        title={gone ? t("share.unavailableTitle") : t("share.errorTitle")}
        actions={
          <>
            {!gone && <button className="btn" onClick={() => refetch()}>{t("common.retry")}</button>}
            {cta}
          </>
        }
        text={gone ? t("share.link_disabled") : t("errors.internal")}
      />
    );
  }
  if (!data) return <ReportSkeleton />;
  return (
    <>
      <div className="rp-banner">
        <p><strong>{t("share.banner")}</strong>{t("share.bannerText")}</p>
        {cta}
      </div>
      <ReportView report={data.data} mode="public" />
      <div className="public-cta">{cta}</div>
    </>
  );
}
