import type { ReactNode } from "react";

/* Simplified Telegram Desktop mock-ups for the four export steps.
 * Drawn with theme tokens (var(--surface) etc.) so they look right in both themes.
 * Labels such as "Export chat history" are Telegram's own English UI strings. */

const FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif";

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="howto-art" viewBox="0 0 320 200" role="img" aria-label={label} fontFamily={FONT}>
      <rect x="8" y="8" width="304" height="184" rx="12" fill="var(--surface)" stroke="var(--border)" />
      {children}
    </svg>
  );
}

function TitleBar({ title }: { title?: string }) {
  return (
    <>
      <path d="M8 20a12 12 0 0112-12h280a12 12 0 0112 12v8H8z" fill="var(--surface-2)" />
      <circle cx="22" cy="20" r="3.5" fill="var(--p1)" />
      <circle cx="34" cy="20" r="3.5" fill="var(--text-muted)" opacity=".5" />
      <circle cx="46" cy="20" r="3.5" fill="var(--p2)" />
      {title && <text x="160" y="23.5" textAnchor="middle" fontSize="9" fill="var(--text-muted)">{title}</text>}
    </>
  );
}

function Row({ y, color, active = false, w = 70 }: { y: number; color: string; active?: boolean; w?: number }) {
  return (
    <g>
      {active && <rect x="14" y={y - 3} width="96" height="30" rx="8" fill="var(--accent)" opacity=".18" stroke="var(--accent)" strokeWidth="1.5" />}
      <circle cx="30" cy={y + 12} r="9" fill={color} />
      <rect x="46" y={y + 4} width={w * 0.6} height="5" rx="2.5" fill="var(--text)" opacity=".75" />
      <rect x="46" y={y + 14} width={w} height="4" rx="2" fill="var(--text-muted)" opacity=".5" />
    </g>
  );
}

function Cursor({ x, y }: { x: number; y: number }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 0l0 15 4-3.5 3 6.5 2.5-1.2-3-6.3 5.2-.3z"
      fill="var(--text)" stroke="var(--surface)" strokeWidth="1.2" strokeLinejoin="round"
    />
  );
}

export function Step1({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <TitleBar title="Telegram Desktop" />
      <line x1="118" y1="28" x2="118" y2="192" stroke="var(--border)" />
      <Row y={36} color="var(--p1)" />
      <Row y={70} color="var(--p2)" w={56} />
      <Row y={104} color="var(--accent)" w={64} />
      <Row y={138} color="var(--text-muted)" w={48} />
      <circle cx="215" cy="104" r="26" fill="var(--accent)" opacity=".16" />
      <path d="M204 106l24-10-7 22-5-8z" fill="var(--accent)" />
      <rect x="170" y="142" width="90" height="5" rx="2.5" fill="var(--text-muted)" opacity=".5" />
    </Frame>
  );
}

export function Step2({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <TitleBar />
      <line x1="118" y1="28" x2="118" y2="192" stroke="var(--border)" />
      <Row y={36} color="var(--text-muted)" w={56} />
      <Row y={70} color="var(--p1)" active w={64} />
      <Row y={104} color="var(--p2)" w={50} />
      <Row y={138} color="var(--accent)" w={60} />
      <Cursor x={88} y={92} />
      <rect x="132" y="48" width="100" height="22" rx="11" fill="var(--surface-2)" />
      <rect x="198" y="80" width="100" height="22" rx="11" fill="var(--p2)" opacity=".85" />
      <rect x="132" y="112" width="70" height="22" rx="11" fill="var(--surface-2)" />
      <rect x="198" y="144" width="100" height="22" rx="11" fill="var(--p2)" opacity=".85" />
    </Frame>
  );
}

export function Step3({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <TitleBar />
      <rect x="8" y="28" width="304" height="30" fill="var(--surface)" />
      <line x1="8" y1="58" x2="312" y2="58" stroke="var(--border)" />
      <circle cx="30" cy="43" r="10" fill="var(--p1)" />
      <rect x="46" y="36" width="60" height="6" rx="3" fill="var(--text)" opacity=".75" />
      <rect x="46" y="46" width="36" height="4" rx="2" fill="var(--text-muted)" opacity=".5" />
      {/* the three dots, highlighted */}
      <circle cx="292" cy="43" r="14" fill="var(--accent)" opacity=".2" stroke="var(--accent)" strokeWidth="1.5" />
      <circle cx="292" cy="37" r="2" fill="var(--text)" /><circle cx="292" cy="43" r="2" fill="var(--text)" /><circle cx="292" cy="49" r="2" fill="var(--text)" />
      {/* menu */}
      <rect x="168" y="62" width="134" height="104" rx="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
      <text x="182" y="83" fontSize="10.5" fill="var(--text)" opacity=".8">Search</text>
      <text x="182" y="103" fontSize="10.5" fill="var(--text)" opacity=".8">Mute</text>
      <rect x="174" y="112" width="122" height="24" rx="7" fill="var(--accent)" />
      <text x="182" y="128" fontSize="10.5" fontWeight="700" fill="var(--on-accent)">Export chat history</text>
      <text x="182" y="154" fontSize="10.5" fill="var(--text)" opacity=".8">Clear history</text>
      <Cursor x={200} y={126} />
      <rect x="22" y="80" width="90" height="20" rx="10" fill="var(--surface-2)" />
      <rect x="60" y="112" width="90" height="20" rx="10" fill="var(--p2)" opacity=".5" />
    </Frame>
  );
}

function Check({ y, label }: { y: number; label: string }) {
  return (
    <g>
      <rect x="40" y={y} width="12" height="12" rx="3" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" />
      <text x="60" y={y + 10} fontSize="10.5" fill="var(--text)" opacity=".8">{label}</text>
    </g>
  );
}

export function Step4({ label }: { label: string }) {
  return (
    <Frame label={label}>
      <TitleBar />
      <rect x="28" y="36" width="264" height="148" rx="12" fill="var(--surface-2)" stroke="var(--border)" />
      <text x="40" y="56" fontSize="11.5" fontWeight="700" fill="var(--text)">Chat export settings</text>
      <Check y={66} label="Photos" />
      <Check y={84} label="Videos" />
      <Check y={102} label="Voice messages" />
      <Check y={120} label="Files" />
      {/* format selector */}
      <text x="188" y="76" fontSize="9.5" fill="var(--text-muted)">Format</text>
      <rect x="184" y="82" width="96" height="24" rx="7" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
      <text x="194" y="98" fontSize="11" fontWeight="700" fill="var(--text)">JSON</text>
      <path d="M262 91l4 4 4-4" fill="none" stroke="var(--text)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* export button */}
      <rect x="196" y="150" width="84" height="26" rx="13" fill="var(--accent)" />
      <text x="238" y="167" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--on-accent)">Export</text>
      <rect x="40" y="152" width="60" height="22" rx="11" fill="none" stroke="var(--border)" strokeWidth="1.5" />
    </Frame>
  );
}

export const HOWTO_ART = { 1: Step1, 2: Step2, 3: Step3, 4: Step4 } as const;
