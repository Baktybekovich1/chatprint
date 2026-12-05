import type { ReactNode } from "react";

/** Full-width state page: icon, h1 heading, explanation and actions (bad link, failed report, load error). */
export default function Notice({ title, children, actions, role }: {
  title: string; children?: ReactNode; actions?: ReactNode; role?: "alert" | "status";
}) {
  return (
    <div className="rp-notice" role={role}>
      <svg className="rp-notice-icon" viewBox="0 0 72 72" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M14 18h30a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H28l-9 8v-8h-5a6 6 0 0 1-6-6V24a6 6 0 0 1 6-6Z" opacity=".55" />
        <path d="M30 30h28a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6h-3v8l-9-8H36" />
        <path d="M24 31v6M24 41v.5" />
      </svg>
      <h1>{title}</h1>
      {children && <p>{children}</p>}
      {actions && <div className="rp-notice-actions">{actions}</div>}
    </div>
  );
}
