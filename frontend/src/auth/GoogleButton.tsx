import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api, ensureCsrf } from "../api/client";
import { resetSession } from "./useMe";

/** `compact`: header placement; shows the icon-only Google button on narrow screens. */
function useNarrow(): boolean {
  const q = "(max-width: 479px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia?.(q).matches ?? false);
  useEffect(() => {
    const m = window.matchMedia?.(q);
    if (!m) return;
    const on = () => setNarrow(m.matches);
    m.addEventListener?.("change", on);
    return () => m.removeEventListener?.("change", on);
  }, []);
  return narrow;
}

export default function GoogleButton({ compact = false }: { compact?: boolean }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [failed, setFailed] = useState(false);
  const narrow = useNarrow();

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
    // Dev without a configured client id: do not crash.
    return (
      <button
        type="button"
        className="btn btn-primary"
        disabled
        title={t("auth.noClientId")}
        aria-label={compact && narrow ? t("auth.signIn") : undefined}
        style={compact && narrow ? { width: 44, padding: 0 } : undefined}
      >
        {compact && narrow ? "G" : t("auth.signIn")}
      </button>
    );
  }

  const from = (location.state as { from?: string } | null)?.from;

  return (
    <div className="google-button">
      <GoogleLogin
        {...(compact && narrow ? { type: "icon" as const, shape: "circle" as const } : {})}
        size="large"
        onSuccess={async ({ credential }) => {
          try {
            setFailed(false);
            await ensureCsrf();
            await api("/auth/google", { method: "POST", json: { credential } });
            await resetSession(qc);
            navigate(from ?? "/upload");
          } catch {
            setFailed(true);
          }
        }}
        onError={() => setFailed(true)}
      />
      {failed && <p role="alert" className="muted">{t("auth.signInFailed")}</p>}
    </div>
  );
}
