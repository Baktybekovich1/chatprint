import type { ReactNode } from "react";

export type EmptyVariant = "empty" | "error" | "notfound" | "unavailable";

/** Small 140px illustration: two chat bubbles in the participant colours (+ a badge per variant). */
export function EmptyArt({ variant = "empty" }: { variant?: EmptyVariant }) {
  return (
    <svg className="empty-art" viewBox="0 0 140 110" fill="none" aria-hidden="true">
      <rect x="10" y="12" width="78" height="44" rx="16" fill="var(--p1)" opacity={variant === "empty" ? 1 : 0.9} />
      <path d="M26 56l-2 14 16-14z" fill="var(--p1)" />
      <rect x="52" y="48" width="78" height="44" rx="16" fill="var(--p2)" />
      <path d="M114 92l4 14-18-14z" fill="var(--p2)" />
      {variant === "empty" && (
        <>
          <rect x="24" y="28" width="38" height="6" rx="3" fill="var(--on-p1)" opacity="0.7" />
          <rect x="24" y="40" width="24" height="6" rx="3" fill="var(--on-p1)" opacity="0.5" />
          <rect x="66" y="64" width="46" height="6" rx="3" fill="var(--on-p2)" opacity="0.7" />
          <rect x="66" y="76" width="28" height="6" rx="3" fill="var(--on-p2)" opacity="0.5" />
        </>
      )}
      {variant === "error" && (
        <g fill="none" stroke="var(--on-p1)" strokeWidth="5" strokeLinecap="round">
          <path d="M49 27v13" /><path d="M49 49v.5" />
        </g>
      )}
      {variant === "notfound" && (
        <text x="49" y="42" textAnchor="middle" fontSize="26" fontWeight="800" fill="var(--on-p1)" fontFamily="system-ui,sans-serif">?</text>
      )}
      {variant === "unavailable" && (
        <g stroke="var(--on-p1)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="39" y="32" width="20" height="14" rx="3" fill="var(--on-p1)" />
          <path d="M43 32v-4a6 6 0 0112 0v4" />
        </g>
      )}
    </svg>
  );
}

type Props = {
  title: string;
  text?: string;
  children?: ReactNode;
  variant?: EmptyVariant;
  /** Render the title as <h1> (full-page states) instead of <h2>. */
  page?: boolean;
  role?: "alert" | "status";
  /** Row of buttons under the text. */
  actions?: ReactNode;
};

export default function EmptyState({ title, text, children, variant = "empty", page = false, role, actions }: Props) {
  const Heading = page ? "h1" : "h2";
  return (
    <div className="card empty-state" role={role}>
      <EmptyArt variant={variant} />
      <Heading>{title}</Heading>
      {text && <p className="muted">{text}</p>}
      {children}
      {actions && <div className="empty-actions">{actions}</div>}
    </div>
  );
}
