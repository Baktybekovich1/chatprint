import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha, axisStyle, completeMonths, gradient, monthAxis } from "../chartTheme";
import { fmtDate, fmtMonth } from "../format";
import { personOf, linePeople } from "../people";
import { Card, Legend, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

export default function Dynamics({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const d = report.sections.dynamics;
  const bal = d.balance_monthly ?? {};
  const resp = d.response_monthly ?? {};
  // A first/last month with only a few observed days would draw a false spike or collapse: drop it.
  const balMonths = completeMonths(Object.keys(bal), report.meta).keys;
  const respMonths = completeMonths(Object.keys(resp), report.meta).keys;
  const lng = i18n.language;
  const pauses = d.pauses ?? [];
  const first = d.first_message;
  const fd = (iso: string) => fmtDate(iso, i18n.language);
  return (
    <Section id="dynamics" title={t("report.sections.dynamics.title")}>
      {balMonths.length > 0 && (
        <Card title={t("report.dynamics.balance")}>
          <Legend people={people} />
          <Chart
            label={t("report.dynamics.balance")}
            height={260}
            build={(tk) => ({
              tooltip: { trigger: "axis", valueFormatter: (x: number) => `${x}%` },
              grid: { left: 8, right: 16, top: 12, bottom: 8, containLabel: true },
              xAxis: monthAxis(balMonths, lng, fmtMonth, tk),
              yAxis: { type: "value", min: 0, max: 100, interval: 25, ...axisStyle(tk), axisLabel: { color: tk.muted, fontSize: tk.fs, formatter: "{value}%" } },
              series: people.map((p) => ({
                name: p.name,
                type: "line",
                stack: "balance",
                smooth: 0.3,
                showSymbol: false,
                lineStyle: { width: 2, color: tk.person(p.index) },
                areaStyle: { color: alpha(tk.person(p.index), 0.6) },
                data: balMonths.map((m) => Math.round((bal[m]?.[p.pid] ?? 0) * 1000) / 10),
              })),
            })}
          />
        </Card>
      )}
      {respMonths.length > 0 && (
        <Card title={t("report.dynamics.response")}>
          <Legend people={linePeople(people)} />
          <Chart
            label={t("report.dynamics.response")}
            height={240}
            build={(tk) => ({
              tooltip: { trigger: "axis", valueFormatter: (x: number | null) => (x == null ? "—" : `${x} ${t("report.dynamics.responseUnit")}`) },
              grid: { left: 8, right: 16, top: 12, bottom: 8, containLabel: true },
              xAxis: monthAxis(respMonths, lng, fmtMonth, tk),
              yAxis: { type: "value", name: t("report.dynamics.responseUnit"), nameTextStyle: { color: tk.muted, fontSize: tk.fs, align: "left" }, ...axisStyle(tk) },
              series: linePeople(people).map((p) => ({
                name: p.name,
                type: "line",
                smooth: 0.3,
                connectNulls: false,
                showSymbol: respMonths.length < 4,
                lineStyle: { width: 3, color: tk.person(p.index) },
                itemStyle: { color: tk.person(p.index) },
                areaStyle: { color: gradient(tk.person(p.index)) },
                data: respMonths.map((m) => {
                  const x = resp[m]?.[p.pid];
                  return x == null ? null : Math.round((x / 60) * 10) / 10;
                }),
              })),
            })}
          />
        </Card>
      )}
      <Card title={t("report.dynamics.pauses")}>
        {pauses.length === 0 ? (
          <p className="rp-hint">{t("report.dynamics.noPauses")}</p>
        ) : (
          <ul className="rp-pauses" style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {pauses.map((ps) => {
              const who = ps.returned_by ? personOf(people, ps.returned_by) : { name: t("report.group.someone") };
              return (
                <li className="rp-pause" key={`${ps.start}-${ps.end}`}>
                  <div>{t("report.dynamics.pause", { days: ps.days, name: who.name })}</div>
                  <div className="rp-hint">{t("report.dynamics.pauseRange", { start: fd(ps.start), end: fd(ps.end) })}</div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      {first && first.by && (
        <Card title={t("report.dynamics.first")}>
          <Stat
            value={<span style={{ color: personOf(people, first.by!).text }}>{personOf(people, first.by!).name}</span>}
            label={t("report.dynamics.first")}
            hint={t("report.dynamics.firstHint", { date: fd(first.date) })}
          />
        </Card>
      )}
    </Section>
  );
}
