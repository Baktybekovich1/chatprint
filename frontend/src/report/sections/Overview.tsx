import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Legend, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

export default function Overview({ report, people, onExport }: SectionProps) {
  const { t, i18n } = useTranslation();
  const { meta, sections: s } = report;
  const n = (v: number) => fmtNumber(v, i18n.language);
  const axes = s.radar.axes;
  return (
    <Section id="overview" title={t("report.sections.overview.title")}>
      <div className="rp-grid-4">
        <Card><Stat value={n(meta.message_count)} label={t("report.stats.messages")} /></Card>
        <Card><Stat value={n(meta.days_span)} label={t("report.stats.days")} /></Card>
        <Card><Stat value={n(sum(s.calls.initiated))} label={t("report.stats.calls")} /></Card>
        <Card><Stat value={n(s.contagious.length)} label={t("report.stats.contagious")} /></Card>
      </div>
      <Card title={t("report.radar.title")}>
        <Legend people={people} />
        <Chart
          label={t("report.radar.title")}
          height={({ compact }) => (compact ? 300 : 360)}
          build={(tk, { compact }) => ({
            tooltip: {},
            radar: {
              radius: compact ? "60%" : "62%",
              center: ["50%", "52%"],
              nameGap: compact ? 6 : 14,
              indicator: axes.map((a) => ({ name: t(`report.radar.${a}`), max: 100 })),
              axisName: { color: tk.text, fontSize: tk.fs + 1 },
              splitLine: { lineStyle: { color: tk.border, opacity: 0.6, type: "dashed" } },
              splitArea: { show: false },
              axisLine: { lineStyle: { color: tk.border, opacity: 0.6 } },
            },
            series: [{
              type: "radar",
              symbolSize: 6,
              data: people.map((p) => ({
                name: p.name,
                value: axes.map((_, i) => s.radar.values[p.pid]?.[i] ?? 0),
                itemStyle: { color: tk.person(p.index) },
                lineStyle: { color: tk.person(p.index), width: 2.5 },
                areaStyle: { color: alpha(tk.person(p.index), 0.22) },
              })),
            }],
          })}
        />
      </Card>
      {onExport && (
        <button type="button" className="btn btn-primary rp-dl" onClick={() => onExport("summary", "chatprint-summary.png")}>
          {t("share.downloadSummary")}
        </button>
      )}
    </Section>
  );
}
