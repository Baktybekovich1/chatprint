import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha, axisStyle } from "../chartTheme";
import { fmtDate, fmtNumber } from "../format";
import { personOf } from "../people";
import { Card, Duel, Duration, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

const OUTCOMES = ["completed", "missed", "busy"] as const;

export default function Calls({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const c = report.sections.calls;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  const total = people.reduce((s, p) => s + (c.initiated[p.pid] ?? 0), 0);
  if (total === 0 && !c.total_seconds) {
    return (
      <Section id="calls" title={t("report.sections.calls.title")}>
        <Card><p className="rp-empty">{t("report.calls.empty")}</p></Card>
      </Section>
    );
  }
  const months = Object.keys(c.monthly ?? {}).sort();
  const longest = c.longest;
  return (
    <Section id="calls" title={t("report.sections.calls.title")}>
      <div className="rp-grid-4">
        <Card><Stat value={n(total)} label={t("report.calls.total")} /></Card>
        <Card><Stat value={<Duration seconds={c.total_seconds} />} label={t("report.calls.totalDuration")} /></Card>
        <Card><Stat value={<Duration seconds={c.avg_seconds} />} label={t("report.calls.avg")} /></Card>
        <Card>
          <Stat
            value={longest ? <Duration seconds={longest.seconds} /> : "—"}
            label={t("report.calls.longest")}
            hint={longest ? t("report.calls.longestHint", { name: personOf(people, longest.by).name, date: fmtDate(longest.date, i18n.language) }) : undefined}
          />
        </Card>
      </div>
      <Card title={t("report.calls.initiated")}>
        <Duel people={people} values={people.map((p) => c.initiated[p.pid] ?? 0)} format={n} />
      </Card>
      <Card title={t("report.calls.outcomes")}>
        <Chart
          label={t("report.calls.outcomes")}
          height={120 + people.length * 44}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            legend: { bottom: 0, textStyle: { color: tk.muted }, itemWidth: 12, itemHeight: 12 },
            grid: { left: 8, right: 16, top: 8, bottom: 56, containLabel: true },
            xAxis: { type: "value", ...axisStyle(tk), minInterval: 1 },
            yAxis: { type: "category", inverse: true, data: people.map((p) => p.name), ...axisStyle(tk), splitLine: { show: false } },
            series: OUTCOMES.map((o, i) => ({
              name: t(`report.calls.${o}`),
              type: "bar",
              stack: "all",
              barMaxWidth: 30,
              itemStyle: { color: alpha(tk.accent, 1 - i * 0.35) },
              emphasis: { focus: "series" },
              data: people.map((p) => c.outcomes[p.pid]?.[o] ?? 0),
            })),
          })}
        />
      </Card>
      {months.length > 0 && (
        <Card title={t("report.calls.monthly")}>
          <Chart
            label={t("report.calls.monthly")}
            height={240}
            minWidth={months.length > 10 ? months.length * 40 : undefined}
            build={(tk) => ({
              tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
              grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
              xAxis: { type: "category", data: months, ...axisStyle(tk), splitLine: { show: false } },
              yAxis: { type: "value", minInterval: 1, ...axisStyle(tk) },
              series: [{ type: "bar", barMaxWidth: 34, itemStyle: { color: tk.accent, borderRadius: [8, 8, 0, 0] }, data: months.map((m) => c.monthly[m]) }],
            })}
          />
        </Card>
      )}
    </Section>
  );
}
