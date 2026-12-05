import { useCallback, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ensureCsrf } from "../api/client";
import ConfirmDialog from "../components/ConfirmDialog";
import GoogleButton from "./GoogleButton";
import { useDismiss } from "../components/useDismiss";
import { displayName, resetSession, useMe } from "./useMe";

export default function UserMenu() {
  const { t } = useTranslation();
  const me = useMe();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  if (me.isPending) return null;
  // The landing hero already has a sign-in button; GSI must be initialised once per page.
  if (!me.data) return pathname === "/" ? null : <GoogleButton compact />;

  async function finish(call: () => Promise<unknown>) {
    try {
      setError(false);
      await ensureCsrf();
      await call();
      setConfirming(false);
      setOpen(false);
      await resetSession(qc);
      navigate("/");
    } catch {
      setError(true);
    }
  }

  const name = displayName(me.data);
  return (
    <div className="user-menu" ref={ref}>
      <button type="button" className="user-trigger" aria-expanded={open} aria-haspopup="menu" aria-label={name} onClick={() => setOpen((o) => !o)}>
        <span className="avatar" aria-hidden="true">{Array.from(name)[0]}</span>
        <span className="user-name" aria-hidden="true">{name}</span>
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
        <ConfirmDialog
          title={t("auth.deleteTitle")}
          body={t("auth.deleteBody")}
          confirmLabel={t("auth.deleteConfirm")}
          error={error ? t("errors.internal") : null}
          onCancel={() => setConfirming(false)}
          onConfirm={() => finish(() => api("/auth/me", { method: "DELETE" }))}
        />
      )}
    </div>
  );
}
