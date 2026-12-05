import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha, axisStyle } from "../chartTheme";
import { fmtDate, fmtMonth, fmtNumber } from "../format";
import type { Chronotype } from "../types";
import { Card, Legend, PersonDot, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

const ICON: Record<Chronotype, string> = { owl: "🦉", lark: "🐤", day: "☀️" };

/** Localized short weekday names, Monday first. */
function weekdays(lng: string): string[] {
  const f = new Intl.DateTimeFormat(lng, { weekday: "short", timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 1 + i)))); // 2024-01-01 is Monday
}

function Pills<T extends string>({ value, options, onChange, label }: {
  value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div className="rp-pills" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" className="rp-pill" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export default function Activity({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const lng = i18n.language;
  const a = report.sections.activity;
  const n = (x: number) => fmtNumber(x, lng);

  const [who, setWho] = useState<string>("all");
  const years = useMemo(
    () => [...new Set(Object.keys(a.calendar).map((d) => d.slice(0, 4)))].sort(),
    [a.calendar],
  );
  const [year, setYear] = useState<string | null>(null);
  const curYear = year && years.includes(year) ? year : years[years.length - 1];

  const days = weekdays(lng);
  const hours = Array.from({ length: 24 }, (_, h) => `${h}`);
  const grid = (pid: string) => {
    const hm = a.heatmap[pid] ?? [];
    return (d: number, h: number) => hm[d]?.[h] ?? 0;
  };
  const heat = useMemo(() => {
    const getters = who === "all" ? people.map((p) => grid(p.pid)) : [grid(who)];
    const out: [number, number, number][] = [];
    for (let d = 0; d < 7; d++) for (let h = 0; h < 24; h++) out.push([h, d, getters.reduce((s, g) => s + g(d, h), 0)]);
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [who, people, a.heatmap]);
  const heatMax = Math.max(1, ...heat.map((x) => x[2]));
  const months = Object.keys(a.monthly).sort();

  const calData = Object.entries(a.calendar).filter(([d]) => d.startsWith(curYear ?? "")).map(([d, c]) => [d, c]);
  const calMax = Math.max(1, ...calData.map((x) => x[1] as number));
  const monthNames = Array.from({ length: 12 }, (_, m) =>
    new Intl.DateTimeFormat(lng, { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2024, m, 1))));
  const sundayFirst = [days[6], ...days.slice(0, 6)];

  return (
    <Section id="activity" title={t("report.sections.activity.title")}>
      <div className="rp-grid-2">
        <Card title={t("report.activity.busiest")}>
          {a.busiest_day ? (
            <Stat value={fmtDate(a.busiest_day.date, lng)} label={t("report.activity.busiestHint", { count: a.busiest_day.count })} />
          ) : <Stat value="—" label="" />}
        </Card>
        <Card title={t("report.activity.streak")}>
          {a.longest_streak ? (
            <Stat
              value={t("report.activity.streakDays", { count: a.longest_streak.days })}
              label={t("report.activity.streakHint", { start: fmtDate(a.longest_streak.start, lng), end: fmtDate(a.longest_streak.end, lng) })}
            />
          ) : <Stat value="—" label="" />}
        </Card>
      </div>

      <Card title={t("report.activity.chronotype")}>
        <div className="rp-duel">
          {people.map((p) => {
            const c = a.chronotype[p.pid];
            return (
              <div className="rp-duel-item" key={p.pid}>
                <div className="rp-duel-name"><PersonDot person={p} />{p.name}</div>
                <div className="rp-chrono">
                  <span className="rp-chrono-icon" aria-hidden>{c ? ICON[c] : ""}</span>
                  <span className="rp-chrono-name" style={{ color: p.color }}>{c ? t(`report.activity.${c}`) : "—"}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card title={t("report.activity.heatmap")}>
        <Pills
          label={t("report.activity.heatmap")}
          value={who}
          onChange={setWho}
          options={[{ id: "all", label: t("report.activity.all") }, ...people.map((p) => ({ id: p.pid, label: p.name }))]}
        />
        <Chart
          label={t("report.activity.heatmap")}
          height={290}
          minWidth={640}
          build={(tk) => ({
            tooltip: { formatter: (p: { value: number[] }) => `${days[p.value[1]]}, ${p.value[0]}:00 — ${n(p.value[2])} ${t("report.activity.messagesUnit")}` },
            grid: { left: 8, right: 8, top: 8, bottom: 44, containLabel: true },
            xAxis: { type: "category", data: hours, splitArea: { show: false }, ...axisStyle(tk), splitLine: { show: false } },
            yAxis: { type: "category", data: days, inverse: true, ...axisStyle(tk), splitLine: { show: false } },
            visualMap: { min: 0, max: heatMax, show: false, inRange: { color: [tk.surface2, alpha(tk.accent, 0.55), tk.accent] } },
            series: [{ type: "heatmap", data: heat, itemStyle: { borderColor: tk.surface, borderWidth: 2, borderRadius: 4 } }],
          })}
        />
      </Card>

      <Card title={t("report.activity.calendar")}>
        {years.length > 1 && (
          <Pills label={t("report.activity.year")} value={curYear} onChange={setYear} options={years.map((y) => ({ id: y, label: y }))} />
        )}
        {curYear ? (
          <Chart
            label={t("report.activity.calendar")}
            height={190}
            minWidth={840}
            build={(tk) => ({
              tooltip: { formatter: (p: { value: [string, number] }) => `${fmtDate(p.value[0], lng)} — ${n(p.value[1])}` },
              visualMap: { min: 0, max: calMax, show: false, inRange: { color: [tk.surface2, alpha(tk.accent, 0.5), tk.accent] } },
              calendar: {
                range: curYear,
                top: 28, left: 36, right: 8,
                cellSize: [14, 14],
                firstDay: 1,
                itemStyle: { color: tk.surface2, borderColor: tk.surface, borderWidth: 3, borderRadius: 4 },
                splitLine: { show: false },
                yearLabel: { show: false },
                dayLabel: { color: tk.muted, nameMap: sundayFirst },
                monthLabel: { color: tk.muted, nameMap: monthNames },
              },
              series: [{ type: "heatmap", coordinateSystem: "calendar", data: calData }],
            })}
          />
        ) : <p className="rp-hint">—</p>}
      </Card>

      <Card title={t("report.activity.monthly")}>
        <Legend people={people} />
        <Chart
          label={t("report.activity.monthly")}
          height={260}
          minWidth={Math.max(320, months.length * 38)}
          build={(tk) => ({
            tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
            grid: { left: 8, right: 8, top: 12, bottom: 8, containLabel: true },
            xAxis: { type: "category", data: months.map((m) => fmtMonth(m, lng)), ...axisStyle(tk), splitLine: { show: false } },
            yAxis: { type: "value", ...axisStyle(tk) },
            series: people.map((p, i) => ({
              name: p.name,
              type: "bar",
              stack: "m",
              barMaxWidth: 28,
              itemStyle: { color: tk.person(p.index), borderRadius: i === people.length - 1 ? [5, 5, 0, 0] : 0 },
              data: months.map((m) => a.monthly[m]?.[p.pid] ?? 0),
            })),
          })}
        />
      </Card>

      <Card title={t("report.activity.both")}>
        <Chart
          label={t("report.activity.both")}
          height={220}
          minWidth={480}
          build={(tk) => ({
            tooltip: { trigger: "axis" },
            grid: { left: 8, right: 16, top: 12, bottom: 8, containLabel: true },
            xAxis: { type: "category", data: hours, boundaryGap: false, ...axisStyle(tk), splitLine: { show: false } },
            yAxis: { type: "value", ...axisStyle(tk) },
            series: [{
              type: "line",
              smooth: true,
              showSymbol: false,
              lineStyle: { width: 3, color: tk.accent },
              areaStyle: { color: alpha(tk.accent, 0.2) },
              data: hours.map((_, h) => a.both_active_by_hour[h] ?? 0),
            }],
          })}
        />
      </Card>
    </Section>
  );
}
