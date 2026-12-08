import { useRef, useState, type DragEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { errorMessage } from "../api/errorMessage";
import { useUpload } from "../api/hooks";
import ErrorBox from "../components/ErrorBox";

const MAX_BYTES = 500 * 1024 * 1024;

export default function Upload() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { start, progress } = useUpload();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorCode, setErrorCode] = useState<unknown>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handle(file: File | undefined) {
    if (!file || uploading) return;
    setErrorCode(null);
    if (!/\.(json|txt|zip)$/i.test(file.name)) return setErrorCode("not_json");
    if (file.size > MAX_BYTES) return setErrorCode("too_large");
    setUploading(true);
    try {
      const versionId = await start(file);
      navigate(`/processing/${versionId}`);
    } catch (e) {
      setErrorCode(e);
      setUploading(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    void handle(e.dataTransfer.files[0]);
  }

  const pct = Math.round(progress * 100);

  return (
    <div className="upload">
      <h1>{t("upload.title")}</h1>
      <p className="muted">
        {t("upload.hint")} <Link to="/#howto" className="upload-howto">{t("upload.howto")}</Link>
      </p>
      <div
        className={`card dropzone${dragOver ? " drag-over" : ""}${uploading ? " disabled" : ""}`}
        data-testid="dropzone"
        onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <span className="drop-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
          </svg>
        </span>
        <p className="drop-title">{dragOver ? t("upload.dropActive") : t("upload.drop")}</p>
        <button type="button" className="btn btn-primary" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {t("upload.choose")}
        </button>
        <input
          ref={inputRef}
          data-testid="file-input"
          type="file"
          accept=".json,.txt,.zip,application/json,text/plain,application/zip"
          hidden
          disabled={uploading}
          onChange={(e) => { void handle(e.target.files?.[0]); e.target.value = ""; }}
        />
        <p className="muted">{t("upload.limit")}</p>
        {uploading && (
          <div className="progress-wrap">
            <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
              <div className="progress-bar" style={{ width: `${pct}%` }} />
            </div>
            <p className="muted">{t("upload.uploading", { pct })}</p>
          </div>
        )}
      </div>
      {errorCode !== null && (
        <ErrorBox message={errorMessage(t, i18n, errorCode)} hint={t("upload.errorHint")} />
      )}
      <section className="card prepare">
        <h2>{t("upload.prepareTitle")}</h2>
        <ul>
          {(["prep1", "prep2", "prep3"] as const).map((k) => (
            <li key={k}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              <span>{t(`upload.${k}`)}</span>
            </li>
          ))}
        </ul>
        <Link to="/#howto" className="upload-howto">{t("upload.howto")}</Link>
      </section>
    </div>
  );
}
