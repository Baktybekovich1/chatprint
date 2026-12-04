import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { axisStyle } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Duel, Legend, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Volume({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const v = report.sections.volume;
  const metrics = ["messages", "words", "chars"] as const;
  return (
    <Section id="volume" title={t("report.sections.volume.title")}>
      <Card title={t("report.volume.avgWords")} hint={t("report.volume.avgWordsHint")}>
        <Duel
          people={people}
          values={people.map((p) => v.avg_words[p.pid] ?? 0)}
          format={(x) => fmtNumber(x ?? 0, i18n.language)}
        />
      </Card>
      <Card title={t("report.volume.chart")}>
        <Legend people={people} />
        <Chart
          label={t("report.volume.chart")}
          height={220 + people.length * 40}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            grid: { left: 8, right: 24, top: 8, bottom: 8, containLabel: true },
            xAxis: { type: "log", min: 1, ...axisStyle(tk), axisLabel: { color: tk.muted, formatter: (x: number) => fmtNumber(x, i18n.language) } },
            yAxis: { type: "category", data: metrics.map((m) => t(`report.volume.${m}`)), inverse: true, ...axisStyle(tk), splitLine: { show: false } },
            series: people.map((p) => ({
              name: p.name,
              type: "bar",
              barMaxWidth: 22,
              itemStyle: { color: tk.person(p.index), borderRadius: [0, 6, 6, 0] },
              label: { show: true, position: "right", color: tk.text, formatter: (x: { value: number }) => fmtNumber(x.value, i18n.language) },
              data: metrics.map((m) => Math.max(v[m][p.pid] ?? 0, 1)),
            })),
          })}
        />
      </Card>
      <Card title={t("report.volume.share")}>
        <Chart
          label={t("report.volume.share")}
          height={260}
          build={(tk) => ({
            tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
            series: [{
              type: "pie",
              radius: ["52%", "76%"],
              avoidLabelOverlap: true,
              itemStyle: { borderColor: tk.surface, borderWidth: 3, borderRadius: 8 },
              label: { color: tk.text, formatter: "{b}\n{d}%" },
              data: people.map((p) => ({
                name: p.name,
                value: v.messages[p.pid] ?? 0,
                itemStyle: { color: tk.person(p.index) },
              })),
            }],
          })}
        />
      </Card>
    </Section>
  );
}
