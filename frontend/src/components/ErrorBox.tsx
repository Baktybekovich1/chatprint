import type { ReactNode } from "react";

export default function ErrorBox({ message, hint, children }: { message: string; hint?: string; children?: ReactNode }) {
  return (
    <div className="card error-box" role="alert">
      <svg className="error-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" /><path d="M12 7v6M12 16.5v.5" />
      </svg>
      <div className="error-body">
        <p className="error-text">{message}</p>
        {hint && <p className="error-hint muted">{hint}</p>}
        {children}
      </div>
    </div>
  );
}
