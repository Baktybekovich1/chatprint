import { useState } from "react";
import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha, catAxis } from "../chartTheme";
import { fmtNumber } from "../format";
import type { Person } from "../people";
import { Card, PersonDot, Section, ShowMore } from "../ui";
import type { PerPid } from "../types";
import type { SectionProps } from "./types";

const PAIRS_COLLAPSED = 5;

export interface Pair { from: Person; to: Person; n: number }

/** Directed pairs between shown people, most frequent first. */
export function topPairs(m: PerPid<PerPid<number>> | undefined, people: Person[]): Pair[] {
  const byId = new Map(people.map((p) => [p.pid, p]));
  const out: Pair[] = [];
  for (const [f, row] of Object.entries(m ?? {})) {
    for (const [to, n] of Object.entries(row)) {
      const a = byId.get(f), b = byId.get(to);
      if (a && b && n > 0) out.push({ from: a, to: b, n });
    }
  }
  return out.sort((x, y) => y.n - x.n || x.from.index - y.from.index || x.to.index - y.to.index);
}

function PairList({ pairs, empty }: { pairs: Pair[]; empty: string }) {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!pairs.length) return <p className="rp-hint">{empty}</p>;
  const list = pairs.slice(0, 20);
  return (
    <>
      <ol className="rp-pairs">
        {(open ? list : list.slice(0, PAIRS_COLLAPSED)).map((x) => (
          <li key={`${x.from.pid}>${x.to.pid}`}>
            <span className="rp-pair-who"><PersonDot person={x.from} /><span className="rp-pair-name">{x.from.name}</span></span>
            <span className="rp-pair-arrow" aria-hidden>→</span>
            <span className="rp-pair-who"><PersonDot person={x.to} /><span className="rp-pair-name">{x.to.name}</span></span>
            <span className="rp-pair-n">{fmtNumber(x.n, i18n.language)}</span>
          </li>
        ))}
      </ol>
      <ShowMore total={list.length} shown={PAIRS_COLLAPSED} expanded={open} onToggle={() => setOpen((v) => !v)} />
    </>
  );
}

export default function Interactions({ report, people }: SectionProps) {
  const { t } = useTranslation();
  const it = report.sections.interactions;
  if (!it) return null;
  const replies = topPairs(it.replies, people);
  const reactions = topPairs(it.reactions, people);
  const names = people.map((p) => p.name);
  const cells: [number, number, number][] = [];
  people.forEach((a, x) => people.forEach((b, y) => {
    const n = it.replies[a.pid]?.[b.pid] ?? 0;
    if (a.pid !== b.pid) cells.push([x, y, n]);
  }));
  const max = Math.max(1, ...cells.map((c) => c[2]));
  return (
    <Section id="interactions" title={t("report.sections.interactions.title")}>
      <Card title={t("report.interactions.replies")} hint={t("report.interactions.repliesHint")}>
        <PairList pairs={replies} empty={t("report.interactions.empty")} />
      </Card>
      <Card title={t("report.interactions.reactions")} hint={t("report.interactions.reactionsHint")}>
        <PairList pairs={reactions} empty={t("report.interactions.empty")} />
      </Card>
      {replies.length > 0 && (
        <Card title={t("report.interactions.matrix")} hint={t("report.interactions.matrixHint")}>
          <Chart
            label={t("report.interactions.matrix")}
            height={({ compact }) => Math.max(240, people.length * (compact ? 28 : 34) + 80)}
            build={(tk, { compact }) => ({
              tooltip: {
                formatter: (p: { value: [number, number, number] }) =>
                  `${names[p.value[0]]} → ${names[p.value[1]]}: <b>${p.value[2]}</b>`,
              },
              grid: { left: 8, right: 8, top: 8, bottom: 8, containLabel: true },
              xAxis: {
                type: "category", data: names, position: "top", ...catAxis(tk),
                axisLabel: { color: tk.muted, fontSize: tk.fs, rotate: compact ? 60 : 35, width: 80, overflow: "truncate" },
                name: t("report.interactions.axisFrom"),
              },
              yAxis: {
                type: "category", data: names, inverse: true, ...catAxis(tk),
                axisLabel: { color: tk.muted, fontSize: tk.fs, width: compact ? 70 : 110, overflow: "truncate" },
              },
              visualMap: { min: 0, max, show: false, inRange: { color: [tk.surface2, alpha(tk.accent, 0.55), tk.accent] } },
              series: [{
                type: "heatmap", data: cells,
                label: { show: !compact || people.length <= 6, color: tk.text, fontSize: tk.fs - 1, formatter: (p: { value: number[] }) => (p.value[2] ? String(p.value[2]) : "") },
                itemStyle: { borderColor: tk.surface, borderWidth: 2, borderRadius: 4 },
              }],
            })}
          />
        </Card>
      )}
    </Section>
  );
}
