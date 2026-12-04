import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { usePublicReport } from "../api/hooks";
import ReportView from "../report/ReportView";

export default function PublicReport() {
  const { t } = useTranslation();
  const { token } = useParams();
  const { data, error, refetch } = usePublicReport(token);
  const cta = <Link className="btn btn-primary" to="/">{t("share.cta")}</Link>;

  if (error) {
    const gone = error instanceof ApiError && error.status === 404;
    return (
      <div className="stack">
        <p>{gone ? t("share.link_disabled") : t("errors.internal")}</p>
        {!gone && <button className="btn" onClick={() => refetch()}>{t("common.retry")}</button>}
        {cta}
      </div>
    );
  }
  if (!data) return <p>{t("common.loading")}</p>;
  return (
    <>
      <ReportView report={data.data} mode="public" />
      <div className="public-cta">{cta}</div>
    </>
  );
}
