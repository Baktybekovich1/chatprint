import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { axisStyle, catAxis } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Duel, Legend, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Initiative({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const s = report.sections.initiative;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  const kinds = ["started", "ended"] as const;
  return (
    <Section id="initiative" title={t("report.sections.initiative.title")}>
      <Card title={t("report.initiative.chart")}>
        <Legend people={people} />
        <Chart
          label={t("report.initiative.chart")}
          height={240}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            grid: { left: 8, right: 16, top: 12, bottom: 8, containLabel: true },
            xAxis: { type: "category", data: kinds.map((k) => t(`report.initiative.${k}`)), ...catAxis(tk) },
            yAxis: { type: "value", ...axisStyle(tk) },
            series: people.map((p) => ({
              name: p.name,
              type: "bar",
              barMaxWidth: 28,
              barGap: "12%",
              itemStyle: { color: tk.person(p.index), borderRadius: [6, 6, 0, 0] },
              label: { show: true, position: "top", color: tk.text, fontSize: tk.fs, fontWeight: 600 },
              data: kinds.map((k) => s[k][p.pid] ?? 0),
            })),
          })}
        />
        <p className="rp-hint">{t("report.initiative.sessions")}: {n(s.sessions_total)}</p>
      </Card>
      <Card title={t("report.initiative.doubleTexts")} hint={t("report.initiative.doubleHint")}>
        <Duel people={people} values={people.map((p) => s.double_texts[p.pid] ?? 0)} format={n} />
      </Card>
    </Section>
  );
}
