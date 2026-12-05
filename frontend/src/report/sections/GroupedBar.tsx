import Chart from "../Chart";
import { axisStyle, catAxis } from "../chartTheme";
import type { Person } from "../people";

/** Vertical bars: one group per category, one bar per participant (participant colors). */
export default function GroupedBar({ people, categories, value, label, height = 240 }: {
  people: Person[];
  categories: string[];
  value: (pid: string, index: number) => number;
  label: string;
  height?: number;
}) {
  return (
    <Chart
      label={label}
      height={height}
      build={(tk) => ({
        tooltip: { trigger: "axis", axisPointer: { type: "shadow" } },
        grid: { left: 8, right: 16, top: 24, bottom: 8, containLabel: true },
        xAxis: { type: "category", data: categories, ...catAxis(tk) },
        yAxis: { type: "value", ...axisStyle(tk) },
        series: people.map((p) => ({
          name: p.name,
          type: "bar",
          barMaxWidth: 28,
          barGap: "12%",
          itemStyle: { color: tk.person(p.index), borderRadius: [6, 6, 0, 0] },
          label: { show: true, position: "top", color: tk.text, fontSize: tk.fs, fontWeight: 600 },
          data: categories.map((_, i) => value(p.pid, i)),
        })),
      })}
    />
  );
}
