import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { useVersion } from "../api/hooks";
import { errorMessage } from "../api/errorMessage";
import ReportView from "../report/ReportView";
import SharePanel from "../share/SharePanel";

export default function ReportPage() {
  const { t, i18n } = useTranslation();
  const { versionId } = useParams();
  const { data, error, refetch } = useVersion(versionId);
  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <p>
        {notFound ? t("report.notFound") : errorMessage(t, i18n, error)}{" "}
        {!notFound && <button className="btn" onClick={() => refetch()}>{t("common.retry")}</button>}
      </p>
    );
  }
  if (!data) return <p>{t("common.loading")}</p>;
  if (data.status === "failed") {
    return (
      <div className="stack">
        <p role="alert">{errorMessage(t, i18n, data.error_code || "internal")}</p>
        <Link className="btn btn-primary" to="/upload">{t("processing.another")}</Link>
      </div>
    );
  }
  if (data.status !== "done" || !data.data) {
    return (
      <div className="stack">
        <p>{t("report.notReady")}</p>
        <Link className="btn" to={`/processing/${versionId ?? data.id}`}>{t("report.openProgress")}</Link>
      </div>
    );
  }
  return (
    <>
      <SharePanel key={`${versionId}-${data.share?.token ?? ""}`} version={{ ...data, id: versionId ?? data.id }} />
      <ReportView report={data.data} mode="owner" />
    </>
  );
}
