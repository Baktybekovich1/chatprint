import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { useVersion } from "../api/hooks";
import { errorMessage } from "../api/errorMessage";
import Notice from "../report/Notice";
import ReportSkeleton from "../report/Skeleton";
import ReportView from "../report/ReportView";
import SharePanel from "../share/SharePanel";

export default function ReportPage() {
  const { t, i18n } = useTranslation();
  const { versionId } = useParams();
  const { data, error, refetch } = useVersion(versionId);
  if (error) {
    const notFound = error instanceof ApiError && error.status === 404;
    return (
      <Notice
        role="alert"
        title={notFound ? t("report.notFoundTitle") : t("report.errorTitle")}
        actions={
          <>
            {!notFound && <button className="btn btn-primary" onClick={() => refetch()}>{t("common.retry")}</button>}
            <Link className="btn" to="/reports">{t("common.myReports")}</Link>
          </>
        }
      >
        {notFound ? t("report.notFound") : errorMessage(t, i18n, error)}
      </Notice>
    );
  }
  if (!data) return <ReportSkeleton />;
  if (data.status === "failed") {
    return (
      <Notice
        role="alert"
        title={t("report.failedTitle")}
        actions={<Link className="btn btn-primary" to="/upload">{t("processing.another")}</Link>}
      >
        {errorMessage(t, i18n, data.error_code || "internal")}
      </Notice>
    );
  }
  if (data.status !== "done" || !data.data) {
    return (
      <Notice
        title={t("report.notReadyTitle")}
        actions={<Link className="btn btn-primary" to={`/processing/${versionId ?? data.id}`}>{t("report.openProgress")}</Link>}
      >
        {t("report.notReady")}
      </Notice>
    );
  }
  return (
    <ReportView
      report={data.data}
      mode="owner"
      afterHero={<SharePanel collapsible key={`${versionId}-${data.share?.token ?? ""}`} version={{ ...data, id: versionId ?? data.id }} />}
    />
  );
}
