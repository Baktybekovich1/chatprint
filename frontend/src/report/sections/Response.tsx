import { linePeople } from "../people";
import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { axisStyle, catAxis, gradient, mix } from "../chartTheme";
import { fmtDate, fmtDuration } from "../format";
import type { BucketKey } from "../types";
import { Card, Duel, Legend, PersonDot, Section, Ranking } from "../ui";
import type { SectionProps } from "./types";

const BUCKETS: BucketKey[] = ["lt1m", "1to5m", "5to30m", "30mto2h", "gt2h"];

export default function Response({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const r = report.sections.response;
  const dur = (x: number | null | undefined) => fmtDuration(x ?? null, t);
  const hours = Array.from({ length: 24 }, (_, h) => `${h}`);
  return (
    <Section id="response" title={t("report.sections.response.title")}>
      <Card title={t("report.response.median")}>
        <Duel people={people} values={people.map((p) => r.median_sec[p.pid] ?? null)} format={dur} ascending />
      </Card>
      <Card title={t("report.response.p90")} hint={t("report.response.p90Hint")}>
        <Duel people={people} values={people.map((p) => r.p90_sec[p.pid] ?? null)} format={dur} ascending />
      </Card>
      <Card title={t("report.response.buckets")}>
        <Chart
          label={t("report.response.buckets")}
          height={120 + people.length * 44}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            legend: { bottom: 0, textStyle: { color: tk.muted, fontSize: tk.fs }, itemWidth: 12, itemHeight: 12, icon: "roundRect" },
            grid: { left: 8, right: 16, top: 8, bottom: 56, containLabel: true },
            xAxis: { type: "value", max: 100, ...axisStyle(tk), axisLabel: { color: tk.muted, fontSize: tk.fs, formatter: "{value}%" } },
            yAxis: { type: "category", inverse: true, data: people.map((p) => p.name), ...catAxis(tk) },
            series: BUCKETS.map((b, i) => ({
              name: t(`report.response.${b}`),
              type: "bar",
              stack: "all",
              barMaxWidth: 30,
              // Sequential ramp of one hue: fast replies light, slow replies saturated.
              itemStyle: { color: mix(tk.accent, tk.text, 0.5 - i * 0.125), borderColor: tk.surface, borderWidth: 1 },
              label: { show: true, fontSize: tk.fs, color: i < 2 ? tk.surface : "#fff", formatter: (x: { value: number }) => (x.value >= 9 ? `${Math.round(x.value)}%` : "") },
              emphasis: { focus: "series" },
              // Percent of each participant's replies falling in the bucket.
              data: people.map((p) => {
                const bs = r.buckets[p.pid];
                const total = bs ? BUCKETS.reduce((a, k) => a + (bs[k] ?? 0), 0) : 0;
                return total ? Math.round(((bs[b] ?? 0) / total) * 1000) / 10 : 0;
              }),
            })),
          })}
        />
      </Card>
      <Card title={t("report.response.byHour")}>
        <Legend people={linePeople(people)} />
        <Chart
          label={t("report.response.byHour")}
          height={260}
          build={(tk, { compact }) => ({
            tooltip: { trigger: "axis", valueFormatter: (x: number | null) => (x == null ? "—" : `${x} ${t("report.response.byHourUnit")}`) },
            grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
            xAxis: { type: "category", data: hours, boundaryGap: false, ...catAxis(tk), axisLabel: { color: tk.muted, fontSize: tk.fs, interval: (i: number) => i % (compact ? 3 : 2) === 0 } },
            yAxis: { type: "value", name: t("report.response.byHourUnit"), nameTextStyle: { color: tk.muted, fontSize: tk.fs, align: "left" }, ...axisStyle(tk) },
            series: linePeople(people).map((p) => ({
              name: p.name,
              type: "line",
              smooth: 0.3,
              connectNulls: false, // null hours leave a gap
              showSymbol: false,
              lineStyle: { width: 3, color: tk.person(p.index) },
              itemStyle: { color: tk.person(p.index) },
              areaStyle: { color: gradient(tk.person(p.index)) },
              data: hours.map((_, h) => {
                const x = r.by_hour[p.pid]?.[h];
                return x == null ? null : Math.round((x / 60) * 10) / 10;
              }),
            })),
          })}
        />
      </Card>
      <Card title={t("report.response.ignore")}>
        {people.length > 2 ? (
          <Ranking people={people} values={people.map((p) => r.longest_ignore[p.pid]?.seconds ?? null)} format={dur} />
        ) : (
        <div className="rp-duel">
          {people.map((p) => {
            const ig = r.longest_ignore[p.pid];
            return (
              <div className="rp-duel-item" key={p.pid}>
                <div className="rp-duel-name"><PersonDot person={p} />{p.name}</div>
                <div className="big-number rp-duel-num" style={{ color: p.text }}>{dur(ig?.seconds)}</div>
                {ig && <div className="rp-hint">{t("report.response.ignoreHint", { date: fmtDate(ig.date, i18n.language) })}</div>}
              </div>
            );
          })}
        </div>
        )}
      </Card>
    </Section>
  );
}
