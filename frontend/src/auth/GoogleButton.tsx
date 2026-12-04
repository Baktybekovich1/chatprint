import { useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { api, ensureCsrf } from "../api/client";
import { ME_KEY } from "./useMe";

export default function GoogleButton() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const [failed, setFailed] = useState(false);

  if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
    // Dev without a configured client id: do not crash.
    return (
      <button type="button" className="btn" disabled title={t("auth.noClientId")}>
        {t("auth.signIn")}
      </button>
    );
  }

  const from = (location.state as { from?: string } | null)?.from;

  return (
    <div className="google-button">
      <GoogleLogin
        onSuccess={async ({ credential }) => {
          try {
            setFailed(false);
            await ensureCsrf();
            await api("/auth/google", { method: "POST", json: { credential } });
            await qc.invalidateQueries({ queryKey: ME_KEY });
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
