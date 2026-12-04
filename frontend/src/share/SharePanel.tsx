import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useShare, type Version } from "../api/hooks";

type Row = { alias: string; hide: boolean };

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback for insecure contexts / old browsers.
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    ta.remove();
  }
}

export default function SharePanel({ version }: { version: Version }) {
  const { t } = useTranslation();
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
  const [copied, setCopied] = useState(false);
  const token = stored?.token;
  const url = token ? `${location.origin}/r/${token}` : "";
  const patch = (pid: string, r: Partial<Row>) => setRows((cur) => ({ ...cur, [pid]: { ...cur[pid], ...r } }));

  function save() {
    const aliases: Record<string, string | null> = {};
    for (const p of people) {
      const r = rows[p.id];
      if (r.hide) aliases[p.id] = null;
      else if (r.alias.trim()) aliases[p.id] = r.alias.trim();
    }
    share.mutate({ enabled, aliases });
  }

  return (
    <section className="card share-panel" aria-labelledby="share-title">
      <h2 id="share-title" className="rp-h2">{t("share.title")}</h2>
      <label className="share-row">
        <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
        {t("share.enabled")}
      </label>
      {enabled && (
        <>
          {url ? (
            <div className="share-row">
              <input readOnly aria-label={t("share.url")} value={url} onFocus={(e) => e.currentTarget.select()} />
              <button type="button" className="btn" onClick={async () => { await copyText(url); setCopied(true); }}>
                {copied ? t("share.copied") : t("share.copy")}
              </button>
            </div>
          ) : (
            <p className="rp-hint">{t("share.tokenAfterSave")}</p>
          )}
          {people.map((p) => (
            <div className="share-person" key={p.id}>
              <input
                aria-label={`${t("share.showAs")}: ${p.name}`}
                placeholder={p.name}
                value={rows[p.id]?.alias ?? ""}
                disabled={rows[p.id]?.hide}
                maxLength={40}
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
          <p className="rp-hint share-consent">{t("share.consent")}</p>
        </>
      )}
      {share.isError && <p role="alert">{t("errors.bad_alias")}</p>}
      <button type="button" className="btn btn-primary" disabled={share.isPending} onClick={save}>
        {share.isPending ? t("share.saving") : share.isSuccess ? t("share.saved") : t("share.save")}
      </button>
    </section>
  );
}
