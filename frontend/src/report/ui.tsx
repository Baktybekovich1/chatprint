import type { ReactNode } from "react";
import type { Person } from "./people";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="rp-section" id={`sec-${id}`} aria-labelledby={`h-${id}`}>
      <h2 id={`h-${id}`} className="rp-h2">{title}</h2>
      <div className="rp-stack">{children}</div>
    </section>
  );
}

export function Card({ title, hint, children, className = "" }: {
  title?: string; hint?: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={`card rp-card ${className}`}>
      {title && <h3 className="rp-h3">{title}</h3>}
      {hint && <p className="rp-hint">{hint}</p>}
      {children}
    </div>
  );
}

export function Stat({ value, label, hint }: { value: ReactNode; label: string; hint?: string }) {
  return (
    <div className="rp-stat">
      <div className="big-number">{value}</div>
      <div className="rp-stat-label">{label}</div>
      {hint && <div className="rp-hint">{hint}</div>}
    </div>
  );
}

export function PersonDot({ person }: { person: Person }) {
  return <span className="rp-dot" style={{ background: person.color }} aria-hidden />;
}

/** One big number per participant, in the participant's color, with an optional share bar. */
export function Duel({ people, values, format = (n) => String(n), caption }: {
  people: Person[];
  values: (number | null | undefined)[];
  format?: (n: number | null | undefined) => string;
  caption?: string;
}) {
  const total = values.reduce<number>((s, v) => s + (v ?? 0), 0);
  return (
    <div className="rp-duel">
      {people.map((p, i) => {
        const v = values[i];
        const pct = total > 0 ? Math.round(((v ?? 0) / total) * 100) : 0;
        return (
          <div className="rp-duel-item" key={p.pid}>
            <div className="rp-duel-name"><PersonDot person={p} />{p.name}</div>
            <div className="big-number rp-duel-num" style={{ color: p.color }}>{format(v)}</div>
            <div className="rp-bar" aria-hidden><span style={{ width: `${pct}%`, background: p.color }} /></div>
            {caption && <div className="rp-hint">{caption}</div>}
          </div>
        );
      })}
    </div>
  );
}

export function Legend({ people }: { people: Person[] }) {
  return (
    <ul className="rp-legend">
      {people.map((p) => (
        <li key={p.pid}><PersonDot person={p} />{p.name}</li>
      ))}
    </ul>
  );
}
