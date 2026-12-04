import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { axisStyle } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Duel, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Night({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const s = report.sections.night;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  return (
    <Section id="night" title={t("report.sections.night.title")}>
      <Card title={t("report.night.chart")}>
        <Chart
          label={t("report.night.chart")}
          height={140 + people.length * 40}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            grid: { left: 8, right: 32, top: 8, bottom: 8, containLabel: true },
            xAxis: { type: "value", ...axisStyle(tk) },
            yAxis: { type: "category", inverse: true, data: people.map((p) => p.name), ...axisStyle(tk), splitLine: { show: false } },
            series: [{
              type: "bar",
              barMaxWidth: 30,
              label: { show: true, position: "right", color: tk.text },
              data: people.map((p) => ({
                value: s.messages[p.pid] ?? 0,
                itemStyle: { color: tk.person(p.index), borderRadius: [0, 8, 8, 0] },
              })),
            }],
          })}
        />
      </Card>
      <div className="rp-grid-2">
        <Card title={t("report.night.lastBefore")} hint={t("report.night.lastHint")}>
          <Duel people={people} values={people.map((p) => s.last_before_sleep[p.pid] ?? 0)} format={n} />
        </Card>
        <Card title={t("report.night.firstMorning")} hint={t("report.night.firstHint")}>
          <Duel people={people} values={people.map((p) => s.first_in_morning[p.pid] ?? 0)} format={n} />
        </Card>
      </div>
    </Section>
  );
}
