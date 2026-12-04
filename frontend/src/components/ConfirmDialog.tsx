import { useTranslation } from "react-i18next";

type Props = {
  title: string;
  body: string;
  confirmLabel: string;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
};

/** In-app modal confirmation (shared by account and report deletion). */
export default function ConfirmDialog({ title, body, confirmLabel, error, onCancel, onConfirm }: Props) {
  const { t } = useTranslation();
  return (
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
        <h2 id="confirm-title">{title}</h2>
        <p>{body}</p>
        {error && <p role="alert">{error}</p>}
        <div className="modal-actions">
          <button type="button" className="btn" onClick={onCancel}>{t("common.cancel")}</button>
          <button type="button" className="btn danger" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
