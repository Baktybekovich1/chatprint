import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import EmptyState from "../components/EmptyState";
import ReportSkeleton from "../report/Skeleton";
import ReportView from "../report/ReportView";
import type { Report } from "../report/types";

async function loadDemo(group: boolean): Promise<Report> {
  const res = await fetch(group ? "/demo-group-report.json" : "/demo-report.json");
  if (!res.ok) throw new Error("demo");
  return res.json();
}

export default function Demo() {
  const { t } = useTranslation();
  const [data, setData] = useState<Report | null>(null);
  const [isError, setError] = useState(false);
  const [params] = useSearchParams();
  const group = params.get("kind") === "group";
  const load = useCallback(() => {
    setError(false);
    setData(null);
    loadDemo(group).then(setData, () => setError(true));
  }, [group]);
  useEffect(load, [load]);
  return (
    <>
      <div className="demo-banner">
        <strong>{t("report.demoBanner")}</strong>
        <Link className="btn" to="/upload">{t("report.demoCta")}</Link>
      </div>
      <nav className="demo-kind" aria-label={t("report.demoBanner")}>
        <Link to="/demo" replace aria-current={group ? undefined : "page"}>{t("report.demoKind.pair")}</Link>
        <Link to="/demo?kind=group" replace aria-current={group ? "page" : undefined}>{t("report.demoKind.group")}</Link>
      </nav>
      {data && <ReportView report={data} mode="demo" />}
      {isError && (
        <EmptyState
        page
        variant="error"
          role="alert"
          title={t("report.errorTitle")}
          actions={<button className="btn btn-primary" onClick={() => load()}>{t("common.retry")}</button>}
        text={t("errors.internal")}
        />
      )}
      {!data && !isError && <ReportSkeleton />}
    </>
  );
}
