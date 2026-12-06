import { forwardRef } from "react";
import { useTranslation } from "react-i18next";
import { fmtDate, fmtDuration, fmtNumber } from "../report/format";
import { personOf, usePeople } from "../report/people";
import { AWARD_ICONS } from "../report/sections/Awards";
import type { Person } from "../report/people";
import type { Report } from "../report/types";

export const SITE = "chatprint.makalabox.com";
export type StoryKind = "summary" | { award: string };

// Literal colours: SVG presentation attributes do not reliably resolve CSS variables on Safari/iOS.
const GRID = "#3d3832";
const MUTED = "#a69e91";
const P_COLORS = ["#ff6b4a", "#6aa2ff"];
export const STORY_W = 1080;
export const STORY_H = 1920;
const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

/** Static SVG radar (no chart library, so the export never waits for async rendering). */
function Radar({ report, colors }: { report: Report; colors: string[] }) {
  const { t } = useTranslation();
  const { axes, values } = report.sections.radar;
  const pids = report.meta.participants.map((p) => p.id);
  const size = 640;
  const c = size / 2;
  const R = 200;
  const pt = (i: number, v: number): [number, number] => {
    const a = (Math.PI * 2 * i) / axes.length - Math.PI / 2;
    return [c + Math.cos(a) * R * (v / 100), c + Math.sin(a) * R * (v / 100)];
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v).join(",")).join(" ");
  return (
    <svg width={560} height={490} viewBox={`0 40 ${size} 560`} role="img" aria-label={t("report.radar.title")}>
      {[25, 50, 75, 100].map((r) => (
        <polygon key={r} points={poly(axes.map(() => r))} fill="none" stroke={GRID} strokeWidth={2} />
      ))}
      {axes.map((a, i) => {
        const [x, y] = pt(i, 100);
        const [lx, ly] = pt(i, 130);
        return (
          <g key={a}>
            <line x1={c} y1={c} x2={x} y2={y} stroke={GRID} strokeWidth={2} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fontSize={32} fill={MUTED}>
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

/** Literal colour for a participant (CSS variables are not safe inside the exported image). */
function colorFor(p: Person): string {
  if (p.index < 2) return P_COLORS[p.index];
  return p.color.startsWith("var(") ? MUTED : p.color;
}

/** Picks a font size by text length so long values never overflow the card. */
function fit(text: string, steps: [number, number][], min: number): number {
  for (const [maxLen, size] of steps) if (text.length <= maxLen) return size;
  return min;
}

/** 1080x1920 share card, rendered off-screen and turned into a PNG by exportImage.
 *  Safe areas for story UI overlays: top 250 px and bottom 300 px hold no key content. */
const StoryCard = forwardRef<HTMLDivElement, { report: Report; kind: StoryKind }>(function StoryCard({ report, kind }, ref) {
  const { t, i18n } = useTranslation();
  const people = usePeople(report);
  const n = (v: number) => fmtNumber(v, i18n.language);
  const { meta, sections: s } = report;
  const colors = people.map(colorFor);

  let body;
  if (kind === "summary") {
    const group = meta.kind === "group";
    const stats: [string, string][] = [
      [n(meta.days_span), t("report.stats.days")],
      group
        ? [n(meta.participants_total ?? people.length), t("report.group.members")]
        : [n(sum(s.calls.initiated)), t("report.stats.calls")],
      [n(s.contagious.length), t("report.stats.contagious")],
    ];
    const longest = Math.max(1, ...people.map((p) => [...p.name].length));
    const nameSize = fit("x".repeat(longest), [[7, 104], [10, 84], [14, 66]], 52);
    const word = s.contagious[0];
    const streak = s.activity.longest_streak;
    let highlight: { label: string; value: string; sub?: string; color?: string } | null = null;
    if (word) {
      const from = personOf(people, word.origin);
      const to = personOf(people, word.adopter);
      highlight = {
        label: t("story.highlight.word"),
        value: `«${word.word}»`,
        sub: t("story.highlight.wordFrom", { from: from.name, to: to.name }),
        color: colorFor(from),
      };
    } else if (streak) {
      highlight = {
        label: t("story.highlight.streak"),
        value: t("story.highlight.streakValue", { n: t("report.duration.d", { n: streak.days }) }),
      };
    }
    body = (
      <>
        {group ? (
          <div className="sc-names" style={{ fontSize: fit(meta.chat_name || "x", [[10, 104], [16, 80], [22, 64]], 52) }}>
            <div className="sc-name sc-name-group">{meta.chat_name || t("report.group.untitled")}</div>
          </div>
        ) : (
          <div className="sc-names" style={{ fontSize: nameSize }}>
            {people.map((p, i) => (
              <div key={p.pid} className="sc-name-row">
                {i > 0 && <div className="sc-amp">&amp;</div>}
                <div className="sc-name" style={{ color: colors[i] }}>{p.name}</div>
              </div>
            ))}
          </div>
        )}
        <p className="sc-period">{fmtDate(meta.first_date, i18n.language)} — {fmtDate(meta.last_date, i18n.language)}</p>
        <div className="sc-hero">
          <div className="sc-hero-num" style={{ fontSize: fit(n(meta.message_count), [[7, 190]], 160) }}>{n(meta.message_count)}</div>
          <div className="sc-hero-label">{t("report.stats.messages")}</div>
        </div>
        {group ? (
          <ol className="sc-podium">
            {people.slice(0, 3).map((p, i) => (
              <li key={p.pid}>
                <span className="sc-podium-pos">{i + 1}</span>
                <span className="sc-podium-name" style={{ color: colors[i] }}>{p.name}</span>
                <span className="sc-podium-n">{n(s.volume.messages[p.pid] ?? 0)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <div className="sc-radar"><Radar report={report} colors={colors} /></div>
        )}
        <div className="sc-stats">
          {stats.map(([v, l]) => (
            <div key={l} className="sc-stat"><div className="sc-num">{v}</div><div className="sc-label">{l}</div></div>
          ))}
        </div>
        {highlight && (
          <div className="sc-highlight">
            <div className="sc-hl-label">{highlight.label}</div>
            <div className="sc-hl-value" style={{ color: highlight.color }}>{highlight.value}</div>
            {highlight.sub && <div className="sc-hl-sub">{highlight.sub}</div>}
          </div>
        )}
      </>
    );
  } else {
    const a = s.awards.find((x) => x.key === kind.award);
    const winner = a?.winner != null ? personOf(people, a.winner) : null;
    const wcolor = winner ? colorFor(winner) : MUTED;
    const value = a?.value == null ? null : kind.award === "speedrunner" ? fmtDuration(a.value, t) : n(a.value);
    const title = t(`awards.${kind.award}.title`, { defaultValue: kind.award });
    const desc = t(`awards.${kind.award}.desc`, { defaultValue: "" });
    const unit = t(`story.unit.${kind.award}`, { defaultValue: "" });
    const name = winner ? winner.name : t("report.awards.tie");
    body = (
      <div className="sc-award" style={{ ["--w" as string]: wcolor }}>
        <div className="sc-award-badge" aria-hidden><span>{AWARD_ICONS[kind.award] ?? "🏆"}</span></div>
        <div className="sc-award-title" style={{ fontSize: fit(title, [[10, 132], [14, 108]], 84) }}>{title}</div>
        {desc && <div className="sc-award-desc">{desc}</div>}
        <div className="sc-award-winner" style={{ color: winner ? wcolor : undefined, fontSize: fit(name, [[9, 112], [14, 88]], 68) }}>{name}</div>
        {winner && value != null && (
          <div className="sc-award-valuebox">
            <div className="sc-award-value" style={{ fontSize: fit(value, [[5, 260], [8, 190], [11, 140]], 104) }}>{value}</div>
            {unit && <div className="sc-award-unit">{unit}</div>}
          </div>
        )}
      </div>
    );
  }

  return (
    <div ref={ref} className="story-card" style={{ width: STORY_W, height: STORY_H }}>
      <div className="sc-body">{body}</div>
      <footer className="sc-brand">
        <div className="sc-brandline"><b>Chatprint</b> · {t("share.slogan")}</div>
        <div className="sc-site">{SITE}</div>
      </footer>
    </div>
  );
});

export default StoryCard;
