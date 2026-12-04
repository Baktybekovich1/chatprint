import { useRef, useState, type DragEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ApiError } from "../api/client";
import { useUpload } from "../api/hooks";
import ErrorBox from "../components/ErrorBox";

const MAX_BYTES = 500 * 1024 * 1024;

export default function Upload() {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { start, progress } = useUpload();
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handle(file: File | undefined) {
    if (!file || uploading) return;
    setErrorCode(null);
    if (!file.name.toLowerCase().endsWith(".json")) return setErrorCode("not_json");
    if (file.size > MAX_BYTES) return setErrorCode("too_large");
    setUploading(true);
    try {
      const versionId = await start(file);
      navigate(`/processing/${versionId}`);
    } catch (e) {
      setErrorCode(e instanceof ApiError ? e.code : "internal");
      setUploading(false);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    void handle(e.dataTransfer.files[0]);
  }

  const errKey = errorCode && `errors.${errorCode}`;
  const pct = Math.round(progress * 100);

  return (
    <div className="upload">
      <h1>{t("upload.title")}</h1>
      <p className="muted">
        {t("upload.hint")} <Link to="/#howto">{t("upload.howto")}</Link>
      </p>
      <div
        className={`card dropzone${dragOver ? " drag-over" : ""}${uploading ? " disabled" : ""}`}
        data-testid="dropzone"
        onDragOver={(e) => { e.preventDefault(); if (!uploading) setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
      >
        <p>{t("upload.drop")}</p>
        <button type="button" className="btn btn-primary" disabled={uploading} onClick={() => inputRef.current?.click()}>
          {t("upload.choose")}
        </button>
        <input
          ref={inputRef}
          data-testid="file-input"
          type="file"
          accept=".json,application/json"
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
      {errKey && (
        <ErrorBox message={i18n.exists(errKey) ? t(errKey) : t("errors.internal")} />
      )}
    </div>
  );
}
