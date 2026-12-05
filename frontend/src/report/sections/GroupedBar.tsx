import Chart from "../Chart";
import { axisStyle } from "../chartTheme";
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
        xAxis: { type: "category", data: categories, ...axisStyle(tk), splitLine: { show: false } },
        yAxis: { type: "value", ...axisStyle(tk) },
        series: people.map((p) => ({
          name: p.name,
          type: "bar",
          barMaxWidth: 34,
          itemStyle: { color: tk.person(p.index), borderRadius: [8, 8, 0, 0] },
          label: { show: true, position: "top", color: tk.text },
          data: categories.map((_, i) => value(p.pid, i)),
        })),
      })}
    />
  );
}
