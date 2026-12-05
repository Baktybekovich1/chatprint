import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { errorMessage } from "../api/errorMessage";
import { useChats, useDeleteChat, useDeleteVersion, useRenameChat } from "../api/hooks";
import type { Chat, ChatVersion } from "../api/hooks";
import ConfirmDialog from "../components/ConfirmDialog";
import EmptyState from "../components/EmptyState";

type Pending = { kind: "chat"; id: number } | { kind: "version"; id: string };

function ChatTitle({ chat }: { chat: Chat }) {
  const { t, i18n } = useTranslation();
  const rename = useRenameChat();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(chat.title);
  const [error, setError] = useState<string | null>(null);

  function save() {
    const title = value.trim();
    if (!title) return setError(t("errors.bad_title"));
    if (title === chat.title) return setEditing(false);
    rename.mutate(
      { id: chat.id, title },
      { onSuccess: () => { setError(null); setEditing(false); }, onError: (e) => setError(errorMessage(t, i18n, e)) },
    );
  }

  if (!editing) {
    return (
      <button type="button" className="chat-title" title={t("reports.rename")} onClick={() => { setValue(chat.title); setError(null); setEditing(true); }}>
        {chat.title}
      </button>
    );
  }
  return (
    <div>
      <input
        autoFocus
        className="chat-title-input"
        aria-label={t("reports.rename")}
        value={value}
        maxLength={200}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") save();
          else if (e.key === "Escape") { setError(null); setEditing(false); }
        }}
        onBlur={() => { if (!rename.isPending) { setError(null); setEditing(false); } }}
      />
      {error && <p role="alert" className="error-text">{error}</p>}
    </div>
  );
}

function VersionRow({ v, onDelete }: { v: ChatVersion; onDelete: () => void }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const date = new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric" }).format(new Date(v.created_at));
  const nf = new Intl.NumberFormat(lang);
  const to = v.status === "done" ? `/reports/${v.id}` : v.status === "failed" ? null : `/processing/${v.id}`;
  const label = (
    <>
      {t("reports.uploaded", { date })}
      {v.message_count != null && <> · {t("reports.messages", { count: v.message_count, n: nf.format(v.message_count) })}</>}
    </>
  );
  return (
    <li className="version-row">
      {to ? <Link to={to}>{label}</Link> : <span>{label}</span>}
      {v.status === "failed" && <span className="badge badge-failed">{t("reports.failed")}</span>}
      {(v.status === "pending" || v.status === "processing") && <span className="badge">{t("reports.inProgress")}</span>}
      <button type="button" className="btn" onClick={onDelete}>{t("reports.deleteVersion")}</button>
    </li>
  );
}

function ChatCard({ chat, onDelete }: { chat: Chat; onDelete: (p: Pending) => void }) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  // first/last dates are plain YYYY-MM-DD: format in UTC so they do not shift a day
  const df = new Intl.DateTimeFormat(i18n.language, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const latestDone = chat.versions.find((v) => v.status === "done");
  const period = latestDone?.first_date && latestDone.last_date
    ? t("reports.period", { from: df.format(new Date(latestDone.first_date)), to: df.format(new Date(latestDone.last_date)) })
    : null;
  return (
    <section className="card chat-card interactive">
      <ChatTitle chat={chat} />
      <div className="chat-meta">
        {latestDone?.message_count != null && (
          <div className="chat-stat">
            <b>{new Intl.NumberFormat(i18n.language).format(latestDone.message_count)}</b>
            <span>{t("reports.messagesShort")}</span>
          </div>
        )}
        <p className="muted">
          {t("reports.versions", { count: chat.versions.length })}
          {period && <> · {period}</>}
        </p>
      </div>
      <div className="chat-actions">
        {latestDone ? (
          <Link className="btn btn-primary" to={`/reports/${latestDone.id}`}>{t("reports.open")}</Link>
        ) : (
          <button type="button" className="btn btn-primary" disabled title={t("reports.noDone")}>{t("reports.open")}</button>
        )}
        <button type="button" className="btn" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {open ? t("reports.hideVersions") : t("reports.showVersions")}
        </button>
        <button type="button" className="btn btn-ghost danger-text spacer" onClick={() => onDelete({ kind: "chat", id: chat.id })}>{t("reports.deleteChat")}</button>
      </div>
      {open && (
        <ul className="version-list">
          {chat.versions.map((v) => (
            <VersionRow key={v.id} v={v} onDelete={() => onDelete({ kind: "version", id: v.id })} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function Reports() {
  const { t, i18n } = useTranslation();
  const chats = useChats();
  const delChat = useDeleteChat();
  const delVersion = useDeleteVersion();
  const [pending, setPending] = useState<Pending | null>(null);
  const [error, setError] = useState<string | null>(null);

  function confirm() {
    if (!pending) return;
    const opts = { onSuccess: () => { setPending(null); setError(null); }, onError: (e: unknown) => setError(errorMessage(t, i18n, e)) };
    if (pending.kind === "chat") delChat.mutate(pending.id, opts);
    else delVersion.mutate(pending.id, opts);
  }

  let content;
  if (chats.isPending) content = <p className="muted">{t("common.loading")}</p>;
  else if (chats.isError) {
    content = (
      <EmptyState
        variant="error"
        role="alert"
        title={t("reports.loadError")}
        actions={<button type="button" className="btn btn-primary" onClick={() => chats.refetch()}>{t("common.retry")}</button>}
      />
    );
  } else if (chats.data.length === 0) {
    content = (
      <EmptyState title={t("reports.emptyTitle")} text={t("reports.emptyText")}>
        <Link className="btn btn-primary" to="/upload">{t("reports.emptyCta")}</Link>
      </EmptyState>
    );
  } else {
    content = (
      <div className="chat-list">
        {chats.data.map((c) => (
          <ChatCard key={c.id} chat={c} onDelete={(p) => { setError(null); setPending(p); }} />
        ))}
      </div>
    );
  }

  const isChat = pending?.kind === "chat";
  return (
    <>
      <div className="reports-head">
        <h1>{t("reports.title")}</h1>
        {chats.data && chats.data.length > 0 && <Link className="btn btn-primary" to="/upload">{t("reports.emptyCta")}</Link>}
      </div>
      {content}
      {pending && (
        <ConfirmDialog
          title={t(isChat ? "reports.deleteChatTitle" : "reports.deleteVersionTitle")}
          body={t(isChat ? "reports.deleteChatBody" : "reports.deleteVersionBody")}
          confirmLabel={t("reports.confirmDelete")}
          error={error}
          onCancel={() => setPending(null)}
          onConfirm={confirm}
        />
      )}
    </>
  );
}
