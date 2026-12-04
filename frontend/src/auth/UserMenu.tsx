import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ensureCsrf } from "../api/client";
import GoogleButton from "./GoogleButton";
import { ME_KEY, useMe } from "./useMe";

export default function UserMenu() {
  const { t } = useTranslation();
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);

  if (me.isPending) return null;
  if (!me.data) return <GoogleButton />;

  async function finish(call: () => Promise<unknown>) {
    try {
      setError(false);
      await ensureCsrf();
      await call();
      setConfirming(false);
      setOpen(false);
      await qc.invalidateQueries({ queryKey: ME_KEY });
      navigate("/");
    } catch {
      setError(true);
    }
  }

  return (
    <div className="user-menu">
      <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {me.data.name}
      </button>
      {open && (
        <div className="user-menu-pop" role="menu">
          <Link to="/reports" role="menuitem" onClick={() => setOpen(false)}>{t("common.myReports")}</Link>
          <button type="button" role="menuitem" onClick={() => finish(() => api("/auth/logout", { method: "POST" }))}>
            {t("common.signOut")}
          </button>
          <button type="button" role="menuitem" onClick={() => setConfirming(true)}>
            {t("auth.deleteAccount")}
          </button>
        </div>
      )}
      {confirming && (
        <div className="modal-backdrop">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="del-title">
            <h2 id="del-title">{t("auth.deleteTitle")}</h2>
            <p>{t("auth.deleteBody")}</p>
            {error && <p role="alert">{t("errors.internal")}</p>}
            <div className="modal-actions">
              <button type="button" className="btn" onClick={() => setConfirming(false)}>{t("common.cancel")}</button>
              <button type="button" className="btn danger" onClick={() => finish(() => api("/auth/me", { method: "DELETE" }))}>
                {t("auth.deleteConfirm")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
