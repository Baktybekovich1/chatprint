import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { isClientError } from "../api/client";
import { usePublicReport } from "../api/hooks";
import Notice from "../report/Notice";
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
      <Notice
        role="alert"
        title={gone ? t("share.unavailableTitle") : t("share.errorTitle")}
        actions={
          <>
            {!gone && <button className="btn" onClick={() => refetch()}>{t("common.retry")}</button>}
            {cta}
          </>
        }
      >
        {gone ? t("share.link_disabled") : t("errors.internal")}
      </Notice>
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
