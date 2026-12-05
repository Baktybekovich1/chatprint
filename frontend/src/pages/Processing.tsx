import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { errorMessage } from "../api/errorMessage";
import { useVersion } from "../api/hooks";
import EmptyState from "../components/EmptyState";

const STAGES = ["parse", "count", "words", "charts"] as const;

export default function Processing() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useVersion(id);

  useEffect(() => {
    if (data?.status === "done") navigate(`/reports/${id}`, { replace: true });
  }, [data?.status, id, navigate]);

  const errText = (e: unknown) => errorMessage(t, i18n, e);

  const retry = <Link to="/upload" className="btn btn-primary">{t("processing.another")}</Link>;

  if (error) {
    return (
      <EmptyState page variant="error" role="alert" title={t("processing.failedTitle")} text={errText(error)} actions={retry}>
        <p className="muted">{t("processing.retryHint")}</p>
      </EmptyState>
    );
  }
  if (data?.status === "failed") {
    return (
      <EmptyState page variant="error" role="alert" title={t("processing.failedTitle")} text={errText(data.error_code)} actions={retry}>
        <p className="muted">{t("processing.retryHint")}</p>
      </EmptyState>
    );
  }

  // Index of the active stage; a queued (pending) job shows the first stage as waiting-active.
  const active =
    data?.status === "done"
      ? STAGES.length
      : data?.status === "pending"
        ? 0
        : STAGES.indexOf(data?.stage as (typeof STAGES)[number]);
  const doneCount = Math.max(0, Math.min(active, STAGES.length));
  const pct = data ? Math.round(((doneCount + (active >= 0 && active < STAGES.length ? 0.5 : 0)) / STAGES.length) * 100) : 0;

  return (
    <div className="processing">
      <div className="proc-head">
        <span className="spinner-dot" aria-hidden="true" />
        <h1>{t("processing.title")}</h1>
      </div>
      <p className="muted">{data ? t("processing.hint") : t("common.loading")}</p>
      <div className="progress" role="progressbar" aria-label={t("processing.title")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
        <div className="progress-bar" style={{ width: `${pct}%` }} />
      </div>
      <ol className="card stage-list">
        {STAGES.map((s, i) => {
          const state = i < active ? "done" : i === active ? "active" : "pending";
          return (
            <li
              key={s}
              data-testid={`stage-${s}`}
              data-state={state}
              className={`stage stage-${state}`}
              aria-current={state === "active" ? "step" : undefined}
            >
              <span className="stage-icon" aria-hidden="true">
                {state === "done" && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                )}
              </span>
              <span>{t(`processing.stages.${s}`)}</span>
              {state === "active" && (
                <span className="stage-wait">
                  {data?.status === "pending" ? t("processing.queued") : t("processing.stepOf", { n: i + 1, total: STAGES.length })}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
