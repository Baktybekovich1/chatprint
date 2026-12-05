import { useTranslation } from "react-i18next";
import { Link, useParams } from "react-router-dom";
import { ApiError } from "../api/client";
import { useVersion } from "../api/hooks";
import { errorMessage } from "../api/errorMessage";
import EmptyState from "../components/EmptyState";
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
      <EmptyState
        page
        variant={notFound ? "notfound" : "error"}
        role="alert"
        title={notFound ? t("report.notFoundTitle") : t("report.errorTitle")}
        actions={
          <>
            {!notFound && <button className="btn btn-primary" onClick={() => refetch()}>{t("common.retry")}</button>}
            <Link className="btn" to="/reports">{t("common.myReports")}</Link>
          </>
        }
        text={notFound ? t("report.notFound") : errorMessage(t, i18n, error)}
      />
    );
  }
  if (!data) return <ReportSkeleton />;
  if (data.status === "failed") {
    return (
      <EmptyState
        page
        variant="error"
        role="alert"
        title={t("report.failedTitle")}
        actions={<Link className="btn btn-primary" to="/upload">{t("processing.another")}</Link>}
        text={errorMessage(t, i18n, data.error_code || "internal")}
      />
    );
  }
  if (data.status !== "done" || !data.data) {
    return (
      <EmptyState
        page
        variant="empty"
        role="status"
        title={t("report.notReadyTitle")}
        actions={<Link className="btn btn-primary" to={`/processing/${versionId ?? data.id}`}>{t("report.openProgress")}</Link>}
        text={t("report.notReady")}
      />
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
