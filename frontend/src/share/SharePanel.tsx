import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { errorMessage } from "../api/errorMessage";
import { useShare, type Version } from "../api/hooks";

type Row = { alias: string; hide: boolean };

const MAX_ALIAS = 40;

/** Alias length is counted in code points (matches the backend's 1-40 characters after trim). */
function aliasInvalid(r: Row): boolean {
  if (r.hide || r.alias === "") return false; // empty = "no alias"
  const n = [...r.alias.trim()].length;
  return n < 1 || n > MAX_ALIAS;
}

/** Returns false when neither the Clipboard API nor the execCommand fallback worked. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fallback for insecure contexts / old browsers.
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try {
      return document.execCommand("copy");
    } catch {
      return false;
    } finally {
      ta.remove();
    }
  }
}

export default function SharePanel({ version, collapsible = false }: { version: Version; collapsible?: boolean }) {
  const { t, i18n } = useTranslation();
  const share = useShare(version.id);
  const people = version.data?.meta.participants ?? [];
  const stored = share.data ?? version.share;
  const [enabled, setEnabled] = useState(stored?.enabled ?? false);
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(
      people.map((p) => {
        const a = stored?.aliases?.[p.id];
        return [p.id, { alias: typeof a === "string" ? a : "", hide: a === null }];
      }),
    ),
  );
  const [open, setOpen] = useState(!collapsible);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const token = stored?.token;
  // Show the link only while the STORED share is enabled (the toggle itself is a draft).
  const url = stored?.enabled && token ? `${location.origin}/r/${token}` : "";
  useEffect(() => {
    setCopied(false);
    setCopyFailed(false);
  }, [url]);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);
  const invalid = people.some((p) => rows[p.id] && aliasInvalid(rows[p.id]));
  const patch = (pid: string, r: Partial<Row>) => setRows((cur) => ({ ...cur, [pid]: { ...cur[pid], ...r } }));

  function save() {
    if (invalid) return;
    const aliases: Record<string, string | null> = {};
    for (const p of people) {
      const r = rows[p.id];
      if (r.hide) aliases[p.id] = null;
      else if (r.alias.trim()) aliases[p.id] = r.alias.trim();
    }
    share.mutate({ enabled, aliases });
  }

  return (
    <section className={`card share-panel${collapsible ? " is-collapsible" : ""}`} aria-labelledby="share-title">
      {collapsible ? (
        <h2 id="share-title" className="share-head">
          <button type="button" className="share-toggle" aria-expanded={open} aria-label={`${t("share.title")}. ${t("share.toggle")}`} onClick={() => setOpen((v) => !v)}>
            <span>{t("share.title")}</span>
            {stored?.enabled && <span className="badge">{t("share.enabled")}</span>}
            <svg className="share-chevron" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </h2>
      ) : (
        <h2 id="share-title" className="rp-h2">{t("share.title")}</h2>
      )}
      {open && (<>
      <label className="share-row">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        {t("share.enabled")}
      </label>
      {enabled && (
        <>
          {url ? (
            <div className="share-row">
              <input readOnly aria-label={t("share.url")} value={url} onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="btn" onClick={async () => { const ok = await copyText(url); setCopied(ok); setCopyFailed(!ok); }}>
                {copied ? t("share.copied") : t("share.copy")}
              </button>
            </div>
          ) : (
            <p className="rp-hint">{t("share.tokenAfterSave")}</p>
          )}
          {copyFailed && <p className="share-error" role="alert">{t("errors.internal")}</p>}
          {people.map((p) => (
            <div className="share-person" key={p.id}>
              <input
                aria-label={`${t("share.showAs")}: ${p.name}`}
                placeholder={p.name}
                value={rows[p.id]?.alias ?? ""}
                disabled={rows[p.id]?.hide}
                aria-invalid={rows[p.id] ? aliasInvalid(rows[p.id]) : false}
                                onChange={(e) => patch(p.id, { alias: e.target.value })}
              />
              <label className="share-row">
                <input
                  type="checkbox"
                  aria-label={t("share.hideName")}
                  checked={rows[p.id]?.hide ?? false}
                  onChange={(e) => patch(p.id, { hide: e.target.checked })}
                />
                {t("share.hideName")}
              </label>
            </div>
          ))}
          {invalid && <p className="share-error" role="alert">{t("share.aliasInvalid")}</p>}
          <p className="rp-hint share-consent">{t("share.consent")}</p>
        </>
      )}
      {share.isError && <p className="share-error" role="alert">{errorMessage(t, i18n, share.error)}</p>}
      <button type="button" className="btn btn-primary" disabled={share.isPending || invalid} onClick={save}>
        {share.isPending ? t("share.saving") : share.isSuccess ? t("share.saved") : t("share.save")}
      </button>
      </>)}
    </section>
  );
}
