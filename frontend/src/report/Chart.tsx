import ReactECharts from "echarts-for-react";
import { baseOption, useChartTokens, type ChartTokens } from "./chartTheme";

interface Props {
  build: (tk: ChartTokens) => Record<string, unknown>;
  height?: number;
  /** Wide charts keep this min width and scroll horizontally inside the card. */
  minWidth?: number;
  label?: string;
}

export default function Chart({ build, height = 260, minWidth, label }: Props) {
  const tk = useChartTokens();
  const option = { ...baseOption(tk), ...build(tk) };
  return (
    <div className="chart-scroll" role={label ? "img" : undefined} aria-label={label}>
      <div style={{ minWidth, height }}>
        <ReactECharts option={option} style={{ height, width: "100%" }} notMerge />
      </div>
    </div>
  );
}
