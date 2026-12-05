import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { initialOf, type Person } from "./people";
import { SECTION_IDS } from "./sectionIds";

export function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const idx = (SECTION_IDS as readonly string[]).indexOf(id);
  return (
    <section className="rp-section" id={`sec-${id}`} aria-labelledby={`h-${id}`}>
      <div className="rp-section-head">
        {idx >= 0 && <span className="rp-eyebrow" aria-hidden>{String(idx + 1).padStart(2, "0")}</span>}
        <h2 id={`h-${id}`} className="rp-h2">{title}</h2>
      </div>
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
      {/* long text values (dates, "n msgs") may wrap at spaces; numbers/durations never break */}
      <div className={`big-number${typeof value === "string" && value.length > 9 ? " rp-stat-long" : ""}`}>{value}</div>
      <div className="rp-stat-label">{label}</div>
      {hint && <div className="rp-hint">{hint}</div>}
    </div>
  );
}

export function PersonDot({ person }: { person: Person }) {
  return <span className="rp-dot" style={{ background: person.color }} aria-hidden />;
}

/** Round avatar with the participant's initial (dark glyph on the bright participant colour). */
export function Avatar({ person, size }: { person: Person; size?: number }) {
  return (
    <span className="rp-avatar" style={{ background: person.color, ...(size ? { width: size, height: size } : null) }} aria-hidden>
      {initialOf(person.name)}
    </span>
  );
}

/** Duration as big digits plus small unit labels, never wrapping: `12<small>h</small> 22<small>min</small>`. */
export function Duration({ seconds }: { seconds: number | null | undefined }) {
  const { t } = useTranslation();
  if (seconds == null) return <>—</>;
  const s = Math.round(seconds);
  const totalMin = Math.round(s / 60);
  const parts: [number, string][] =
    s < 60 ? [[s, "s"]]
    : totalMin < 60 ? [[totalMin, "min"]]
    : totalMin >= 1440 ? [[Math.floor(totalMin / 1440), "d"], [Math.floor((totalMin % 1440) / 60), "h"]]
    : [[Math.floor(totalMin / 60), "h"], [totalMin % 60, "min"]];
  return (
    <span className="rp-dur">
      {parts.filter(([n], i) => i === 0 || n > 0).map(([n, u]) => (
        <span key={u} className="rp-dur-part">{n}<small>{t(`report.durationUnit.${u}`)}</small></span>
      ))}
    </span>
  );
}

/** Collapsible wrapper for long lists: shows `children` as given and a toggle that the caller drives. */
export function ShowMore({ total, shown, expanded, onToggle }: {
  total: number; shown: number; expanded: boolean; onToggle: () => void;
}) {
  const { t } = useTranslation();
  if (total <= shown && !expanded) return null;
  return (
    <button type="button" className="rp-linkbtn rp-more" aria-expanded={expanded} onClick={onToggle}>
      {expanded ? t("report.list.showLess") : t("report.list.showAll", { n: total })}
    </button>
  );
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
            <div className="big-number rp-duel-num" style={{ color: p.text }}>{format(v)}</div>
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

/** One column per participant (auto-fit grid); the render callback fills the column body. */
export function PeopleColumns({ people, children }: { people: Person[]; children: (p: Person) => ReactNode }) {
  return (
    <div className="rp-cols">
      {people.map((p) => (
        <div className="rp-col" key={p.pid}>
          <div className="rp-duel-name"><PersonDot person={p} />{p.name}</div>
          {children(p)}
        </div>
      ))}
    </div>
  );
}

const TOP_COLLAPSED = 5;

/** Ranked `[item, count]` list (first 5, the rest behind a toggle); an empty list renders the fallback text. */
export function TopList({ items, empty, limit }: { items: [string, number][] | undefined; empty: string; limit?: number }) {
  const [open, setOpen] = useState(false);
  const list = (items ?? []).slice(0, limit);
  if (!list.length) return <p className="rp-hint">{empty}</p>;
  return (
    <>
      <ol className="rp-top">
        {(open ? list : list.slice(0, TOP_COLLAPSED)).map(([k, n]) => (
          <li key={k}><span className="rp-top-k">{k}</span><span className="rp-top-n">{n}</span></li>
        ))}
      </ol>
      <ShowMore total={list.length} shown={TOP_COLLAPSED} expanded={open} onToggle={() => setOpen((v) => !v)} />
    </>
  );
}

/** Small tile: icon, big value, label (used for records, media and call figures). */
export function Tile({ icon, value, label, hint, children }: {
  icon?: string; value?: ReactNode; label: string; hint?: string; children?: ReactNode;
}) {
  return (
    <div className="rp-tile">
      {icon && <div className="rp-tile-icon" aria-hidden>{icon}</div>}
      <div className="rp-tile-label">{label}</div>
      {value != null && <div className="big-number rp-tile-value">{value}</div>}
      {children}
      {hint && <div className="rp-hint">{hint}</div>}
    </div>
  );
}
