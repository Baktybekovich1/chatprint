import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { alpha, axisStyle, gradient, catAxis, completeMonths, monthAxis } from "../chartTheme";
import { fmtDate, fmtMonth, fmtNumber } from "../format";
import type { Chronotype } from "../types";
import { Card, Legend, PersonDot, Section, Stat } from "../ui";
import type { SectionProps } from "./types";

/** Heatmap geometry: cells always fill the card width, container height equals content (no empty strip). */
function heatGeom(width: number) {
  const left = width < 420 ? 34 : 44, bottom = 22;
  const cell = Math.min(34, Math.max(14, (width - left - 2) / 24));
  return { left, bottom, height: Math.round(7 * cell + bottom + 2) };
}

/** Calendar geometry. Phones: two stacked half-years so cells stay ~10px instead of 5px. */
function calGeom(width: number) {
  const halves = width < 420;
  const left = 26, right = 4;
  const cell = Math.max(6, Math.min(18, Math.floor((width - left - right) / (halves ? 27 : 54))));
  const rowH = 24 + 7 * cell + 8;
  return { halves, left, right, cell, rowH, height: rowH * (halves ? 2 : 1) };
}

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
  const { keys: shown, partial } = useMemo(() => completeMonths(Object.keys(a.monthly), report.meta), [a.monthly, report.meta]);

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
                  <span className="rp-chrono-name" style={{ color: p.text }}>{c ? t(`report.activity.${c}`) : "—"}</span>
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
          height={({ width }) => heatGeom(width).height}
          build={(tk, { width, compact }) => {
            const g = heatGeom(width);
            return {
              tooltip: { formatter: (p: { value: number[] }) => `${days[p.value[1]]}, ${p.value[0]}:00 — ${n(p.value[2])} ${t("report.activity.messagesUnit")}` },
              grid: { left: g.left, right: 2, top: 2, bottom: g.bottom },
              xAxis: { type: "category", data: hours, splitArea: { show: false }, ...catAxis(tk), axisLine: { show: false }, axisLabel: { color: tk.muted, fontSize: tk.fs, interval: (i: number) => i % (compact ? 3 : 2) === 0 } },
              yAxis: { type: "category", data: days, inverse: true, ...catAxis(tk), axisLine: { show: false }, axisLabel: { color: tk.muted, fontSize: tk.fs, interval: 0 } },
              visualMap: { min: 0, max: heatMax, show: false, inRange: { color: [tk.surface2, alpha(tk.accent, 0.55), tk.accent] } },
              series: [{ type: "heatmap", data: heat, itemStyle: { borderColor: tk.surface, borderWidth: compact ? 1 : 2, borderRadius: compact ? 2 : 4 } }],
            };
          }}
        />
      </Card>

      <Card title={t("report.activity.calendar")}>
        {years.length > 1 && (
          <Pills label={t("report.activity.year")} value={curYear} onChange={setYear} options={years.map((y) => ({ id: y, label: y }))} />
        )}
        {curYear ? (
          <Chart
            label={t("report.activity.calendar")}
            height={({ width }) => calGeom(width).height}
            build={(tk, { width }) => {
              const { halves, left, right, cell, rowH } = calGeom(width);
              const common = (range: [string, string], top: number, showMonth: boolean) => ({
                range, top, left, right,
                cellSize: [cell, cell],
                orient: "horizontal",
                firstDay: 1,
                itemStyle: { color: tk.surface2, borderColor: tk.surface, borderWidth: cell > 9 ? 2 : 1, borderRadius: 3 },
                splitLine: { show: false },
                yearLabel: { show: false },
                dayLabel: { color: tk.muted, fontSize: tk.fs - 1, nameMap: sundayFirst.map((d, i) => (i === 1 || i === 3 || i === 5 ? d : "")), margin: 6 },
                monthLabel: { show: showMonth, color: tk.muted, fontSize: tk.fs, nameMap: monthNames, margin: 6 },
              });
              const ranges: [string, string][] = halves
                ? [[`${curYear}-01-01`, `${curYear}-06-30`], [`${curYear}-07-01`, `${curYear}-12-31`]]
                : [[`${curYear}-01-01`, `${curYear}-12-31`]];
              return {
                tooltip: { formatter: (p: { value: [string, number] }) => `${fmtDate(p.value[0], lng)} — ${n(p.value[1])}` },
                visualMap: { min: 0, max: calMax, show: false, inRange: { color: [tk.surface2, alpha(tk.accent, 0.5), tk.accent] } },
                calendar: ranges.map((r, i) => common(r, 22 + i * rowH, true)),
                series: ranges.map((_, i) => ({ type: "heatmap", coordinateSystem: "calendar", calendarIndex: i, data: calData })),
              };
            }}
          />
        ) : <p className="rp-hint">—</p>}
      </Card>

      <Card title={t("report.activity.monthly")}>
        <Legend people={people} />
        <Chart
          label={t("report.activity.monthly")}
          height={260}
          build={(tk) => ({
            tooltip: {
              trigger: "axis", axisPointer: { type: "shadow" },
              formatter: (ps: { axisValue: string; dataIndex: number; marker: string; seriesName: string; value: number }[]) =>
                `${ps[0].axisValue}${partial.has(shown[ps[0].dataIndex]) ? ` (${t("report.charts.partial")})` : ""}<br/>` +
                ps.map((x) => `${x.marker}${x.seriesName}: <b>${n(x.value)}</b>`).join("<br/>"),
            },
            grid: { left: 8, right: 8, top: 12, bottom: 8, containLabel: true },
            xAxis: monthAxis(shown, lng, fmtMonth, tk, true),
            yAxis: { type: "value", name: t("report.activity.messagesUnit"), nameTextStyle: { color: tk.muted, fontSize: tk.fs, align: "left" }, ...axisStyle(tk) },
            series: people.map((p, i) => ({
              name: p.name,
              type: "bar",
              stack: "m",
              barMaxWidth: 28,
              itemStyle: { color: tk.person(p.index), borderRadius: i === people.length - 1 ? [6, 6, 0, 0] : 0 },
              data: shown.map((m) => ({
                value: a.monthly[m]?.[p.pid] ?? 0,
                itemStyle: partial.has(m) ? { opacity: 0.45 } : undefined,
              })),
            })),
          })}
        />
      </Card>

      {report.meta.kind !== "group" && (
      <Card title={t("report.activity.both")}>
        <Chart
          label={t("report.activity.both")}
          height={220}
          build={(tk, { compact }) => ({
            tooltip: { trigger: "axis", formatter: (ps: { name: string; value: number }[]) => `${ps[0].name}:00<br/><b>${n(ps[0].value)}</b>` },
            grid: { left: 8, right: 16, top: 12, bottom: 8, containLabel: true },
            xAxis: { type: "category", data: hours, boundaryGap: false, ...catAxis(tk), axisLabel: { color: tk.muted, fontSize: tk.fs, interval: (i: number) => i % (compact ? 3 : 2) === 0 } },
            yAxis: { type: "value", ...axisStyle(tk) },
            series: [{
              type: "line",
              smooth: 0.3,
              showSymbol: false,
              lineStyle: { width: 3, color: tk.accent },
              areaStyle: { color: gradient(tk.accent) },
              data: hours.map((_, h) => a.both_active_by_hour[h] ?? 0),
            }],
          })}
        />
      </Card>
      )}
    </Section>
  );
}
