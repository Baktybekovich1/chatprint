import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactECharts from "echarts-for-react";
import { baseOption, useChartTokens, type ChartTokens } from "./chartTheme";
import "./chartKit.css";

/** Measured geometry handed to `build` so charts can fit the card instead of scrolling. */
export interface ChartCtx {
  /** Chart drawing width in px. */
  width: number;
  /** Narrow card (phones): use sparser labels and tighter margins. */
  compact: boolean;
}

interface Props {
  build: (tk: ChartTokens, ctx: ChartCtx) => Record<string, unknown>;
  height?: number | ((ctx: ChartCtx) => number);
  /**
   * Only for charts that cannot fit a phone; the chart then scrolls horizontally inside the card
   * with an edge fade (and a hint line) so the scroll is discoverable.
   */
  minWidth?: number;
  label?: string;
}

const COMPACT_BELOW = 420;

export default function Chart({ build, height = 260, minWidth, label }: Props) {
  const tk = useChartTokens();
  const outer = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(0);
  const [fade, setFade] = useState<"" | "start" | "end" | "both">("");

  useLayoutEffect(() => {
    const el = outer.current;
    if (!el) return;
    setW(el.clientWidth);
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const avail = w || 360;
  const width = Math.max(minWidth ?? 0, avail);
  const scrollable = width > avail + 1;
  const ctx: ChartCtx = { width, compact: avail < COMPACT_BELOW };
  const h = typeof height === "function" ? height(ctx) : height;
  const option = { ...baseOption(tk), ...build(tk, ctx) };

  const update = () => {
    const el = outer.current;
    if (!el || !scrollable) return setFade("");
    const atStart = el.scrollLeft <= 2;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 2;
    setFade(atStart && atEnd ? "" : atStart ? "end" : atEnd ? "start" : "both");
  };
  useEffect(update, [scrollable, width]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="cp-chart" data-scrollable={scrollable} role={label ? "img" : undefined} aria-label={label}>
      <div ref={outer} className="cp-chart-scroll" data-fade={fade} onScroll={update}>
        <div style={{ width: scrollable ? width : "100%", height: h }}>
          <ReactECharts option={option} style={{ height: h, width: "100%" }} notMerge />
        </div>
      </div>
      {scrollable && <p className="cp-chart-hint" aria-hidden>←→</p>}
    </div>
  );
}
