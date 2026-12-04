import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { fmtDate, fmtDuration, fmtNumber } from "../report/format";
import { personOf, usePeople } from "../report/people";
import { AWARD_ICONS } from "../report/sections/Awards";
import type { Report } from "../report/types";

export type StoryKind = "summary" | { award: string };

// Literal colours: SVG presentation attributes do not reliably resolve CSS variables on Safari/iOS.
const GRID = "#343948";
const MUTED = "#9aa0ad";
const P_COLORS = ["#ff7a59", "#2fc4b2"];
const W = 1080;
const H = 1920;
const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

/** Static SVG radar (no chart library, so the export never waits for async rendering). */
function Radar({ report, colors }: { report: Report; colors: string[] }) {
  const { t } = useTranslation();
  const { axes, values } = report.sections.radar;
  const pids = report.meta.participants.map((p) => p.id);
  const size = 760;
  const c = size / 2;
  const R = 250;
  const pt = (i: number, v: number): [number, number] => {
    const a = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(",")).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={t("report.radar.title")}>
      {[25, 50, 75, 100].map((r) => (
        <polygon key={r} points={poly(axes.map(() => r))} fill="none" stroke={GRID} strokeWidth={2} />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 122);
        return (
          <g key={a}>
            <line x1={c} y1={c} x2={x} y2={y} stroke={GRID} strokeWidth={2} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={30} fill={MUTED}>
              {t(`report.radar.${a}`)}
            </text>
          </g>
        );
      })}
      {pids.map((pid, k) => (
        <polygon
          key={pid}
          points={poly(axes.map((_, i) => values[pid]?.[i] ?? 0))}
          fill={colors[k]}
          fillOpacity={0.25}
          stroke={colors[k]}
          strokeWidth={6}
        />
      ))}
    </svg>
  );
}

/** 1080x1920 share card, rendered off-screen and turned into a PNG by exportImage. */
const StoryCard = forwardRef<HTMLDivElement, { report: Report; kind: StoryKind }>(function StoryCard({ report, kind }, ref) {
  const { t, i18n } = useTranslation();
  const people = usePeople(report);
  const n = (v: number) => fmtNumber(v, i18n.language);
  const { meta, sections: s } = report;

  let body;
  if (kind === "summary") {
    const stats: [string, string][] = [
      [n(meta.message_count), t("report.stats.messages")],
      [n(meta.days_span), t("report.stats.days")],
      [n(sum(s.calls.initiated)), t("report.stats.calls")],
      [n(s.contagious.length), t("report.stats.contagious")],
    ];
    body = (
      <>
        <h1 className="sc-names">
          {people.map((p, i) => (
            <span key={p.pid}>
              {i > 0 && <span className="sc-amp"> &amp; </span>}
              <span style={{ color: p.color }}>{p.name}</span>
            </span>
          ))}
        </h1>
        <p className="sc-period">{fmtDate(meta.first_date, i18n.language)} — {fmtDate(meta.last_date, i18n.language)}</p>
        <div className="sc-radar"><Radar report={report} colors={people.map((p) => p.index < 2 ? P_COLORS[p.index] : p.color)} /></div>
        <div className="sc-stats">
          {stats.map(([v, l]) => (
            <div key={l} className="sc-stat"><div className="sc-num">{v}</div><div className="sc-label">{l}</div></div>
          ))}
        </div>
      </>
    );
  } else {
    const a = s.awards.find((x) => x.key === kind.award);
    const winner = a?.winner != null ? personOf(people, a.winner) : null;
    const value = a?.value == null ? null : kind.award === "speedrunner" ? fmtDuration(a.value, t) : n(a.value);
    body = (
      <div className="sc-award">
        <div className="sc-award-icon" aria-hidden>{AWARD_ICONS[kind.award] ?? "🏆"}</div>
        <div className="sc-award-title">{t(`awards.${kind.award}.title`, { defaultValue: kind.award })}</div>
        <div className="sc-award-desc">{t(`awards.${kind.award}.desc`, { defaultValue: "" })}</div>
        <div className="sc-award-winner" style={{ color: winner?.color }}>{winner ? winner.name : t("report.awards.tie")}</div>
        {winner && value != null && <div className="sc-award-value">{value}</div>}
      </div>
    );
  }

  return (
    <div ref={ref} className="story-card" style={{ width: W, height: H }}>
      <div className="sc-body">{body}</div>
      <footer className="sc-brand">
        <div className="sc-logo">Chatprint</div>
        <div className="sc-slogan">{t("share.slogan")}</div>
      </footer>
    </div>
  );
});

export default StoryCard;
