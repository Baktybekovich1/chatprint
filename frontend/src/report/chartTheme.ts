import { useEffect, useMemo, useState } from "react";
import { colorOf } from "./people";

/** Resolved (concrete) colors for ECharts, read from the CSS variables of the active theme. */
export interface ChartTokens {
  text: string;
  muted: string;
  border: string;
  surface: string;
  surface2: string;
  accent: string;
  /** Concrete color of the participant with this index. */
  person: (index: number) => string;
}

const FALLBACK = {
  text: "#f3f4f7", muted: "#9aa0ad", border: "#2b2f3a", surface: "#181a21",
  surface2: "#21242d", accent: "#7c6cff", p1: "#ff7a59", p2: "#2fc4b2",
};

function read(): ChartTokens {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const p1 = v("--p1", FALLBACK.p1);
  const p2 = v("--p2", FALLBACK.p2);
  return {
    text: v("--text", FALLBACK.text),
    muted: v("--text-muted", FALLBACK.muted),
    border: v("--border", FALLBACK.border),
    surface: v("--surface", FALLBACK.surface),
    surface2: v("--surface-2", FALLBACK.surface2),
    accent: v("--accent", FALLBACK.accent),
    person: (i) => (i === 0 ? p1 : i === 1 ? p2 : colorOf(i)),
  };
}

/** Re-reads tokens when the theme changes (data-theme attribute or system preference). */
export function useChartTokens(): ChartTokens {
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const bump = () => setVersion((n) => n + 1);
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia?.("(prefers-color-scheme: light)");
    mq?.addEventListener?.("change", bump);
    return () => {
      mo.disconnect();
      mq?.removeEventListener?.("change", bump);
    };
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [version]);
}

/** "#rrggbb" + alpha -> rgba(); other formats are returned unchanged. */
export function alpha(color: string, a: number): string {
  const m = /^#([0-9a-f]{6})$/i.exec(color);
  if (!m) return color;
  const n = parseInt(m[1], 16);
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/** Base options shared by all charts: transparent bg, themed text, soft grid. */
export function baseOption(tk: ChartTokens) {
  return {
    backgroundColor: "transparent",
    textStyle: { color: tk.muted, fontFamily: "inherit" },
    animationDuration: 600,
    tooltip: {
      backgroundColor: tk.surface2,
      borderColor: tk.border,
      textStyle: { color: tk.text },
      confine: true,
    },
  };
}

export function axisStyle(tk: ChartTokens) {
  return {
    axisLine: { lineStyle: { color: tk.border } },
    axisTick: { show: false },
    axisLabel: { color: tk.muted },
    splitLine: { lineStyle: { color: tk.border, opacity: 0.6 } },
  };
}
