import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ApiError } from "../api/client";
import { useVersion } from "../api/hooks";
import ErrorBox from "../components/ErrorBox";

const STAGES = ["parse", "count", "words", "charts"] as const;

export default function Processing() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, error } = useVersion(id);

  useEffect(() => {
    if (data?.status === "done") navigate(`/reports/${id}`, { replace: true });
  }, [data?.status, id, navigate]);

  const errText = (code: string) => {
    const key = `errors.${code}`;
    return i18n.exists(key) ? t(key) : t("errors.internal");
  };

  const retry = <Link to="/upload" className="btn btn-primary">{t("processing.another")}</Link>;

  if (error) {
    return (
      <div className="processing">
        <ErrorBox message={errText(error instanceof ApiError ? error.code : "internal")}>{retry}</ErrorBox>
      </div>
    );
  }
  if (data?.status === "failed") {
    return (
      <div className="processing">
        <ErrorBox message={errText(data.error_code)}>{retry}</ErrorBox>
      </div>
    );
  }

  // Index of the active stage; -1 while pending (before the first stage).
  const active = data?.status === "done" ? STAGES.length : STAGES.indexOf(data?.stage as (typeof STAGES)[number]);

  return (
    <div className="processing">
      <h1>{t("processing.title")}</h1>
      <p className="muted">{data ? t("processing.hint") : t("common.loading")}</p>
      <ol className="card stage-list">
        {STAGES.map((s, i) => {
          const state = i < active ? "done" : i === active ? "active" : "pending";
          const icon = state === "done" ? "✓" : state === "active" ? "…" : "○";
          return (
            <li key={s} data-testid={`stage-${s}`} data-state={state} className={`stage stage-${state}`}>
              <span className="stage-icon" aria-hidden="true">{icon}</span>
              <span>{t(`processing.stages.${s}`)}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
