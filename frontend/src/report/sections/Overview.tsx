import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Legend, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);

export default function Overview({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const { meta, sections: s } = report;
  const n = (v: number) => fmtNumber(v, i18n.language);
  const axes = s.radar.axes;
  const group = meta.kind === "group";
  // A radar with a dozen polygons is unreadable: a group shows its five most active members.
  const radarPeople = group ? people.slice(0, 5) : people;
  // Shares in a group are small: scale the axes to the largest shown value instead of 100%.
  const radarMax = group
    ? Math.max(10, Math.ceil(Math.max(...radarPeople.flatMap((p) => s.radar.values[p.pid] ?? [0])) / 10) * 10)
    : 100;
  return (
    <Section id="overview" title={t("report.sections.overview.title")}>
      <div className="rp-grid-4">
        <Card><Stat value={n(meta.message_count)} label={t("report.stats.messages")} /></Card>
        <Card><Stat value={n(meta.days_span)} label={t("report.stats.days")} /></Card>
        {group
          ? <Card><Stat value={n(meta.participants_total ?? people.length)} label={t("report.group.members")} /></Card>
          : <Card><Stat value={n(sum(s.calls.initiated))} label={t("report.stats.calls")} /></Card>}
        <Card><Stat value={n(s.contagious.length)} label={t("report.stats.contagious")} /></Card>
      </div>
      <Card title={t("report.radar.title")} hint={group ? t("report.group.radarHint") : undefined}>
        <Legend people={radarPeople} />
        <Chart
          label={t("report.radar.title")}
          height={({ compact }) => (compact ? 300 : 360)}
          build={(tk, { compact }) => ({
            tooltip: {},
            radar: {
              radius: compact ? "60%" : "62%",
              center: ["50%", "52%"],
              nameGap: compact ? 6 : 14,
              indicator: axes.map((a) => ({ name: t(`report.radar.${a}`), max: radarMax })),
              axisName: { color: tk.text, fontSize: tk.fs + 1 },
              splitLine: { lineStyle: { color: tk.border, opacity: 0.6, type: "dashed" } },
              splitArea: { show: false },
              axisLine: { lineStyle: { color: tk.border, opacity: 0.6 } },
            },
            series: [{
              type: "radar",
              symbolSize: 6,
              data: radarPeople.map((p) => ({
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
    </Section>
  );
}
