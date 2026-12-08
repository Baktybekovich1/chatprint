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
  /** Text-safe (contrast-checked) variant of the participant color; falls back to person(). */
  personText: (index: number) => string;
  /** Concrete font sizes (px). */
  fs: number;
}

// Used only when CSS variables are unavailable (tests/SSR); mirrors the tokens in styles.css.
const FALLBACK_DARK = {
  text: "#eef1f3", muted: "#8d97a0", border: "#262d33", surface: "#181d21",
  surface2: "#232a2f", accent: "#12a37e", p1: "#e8663f", p2: "#12a37e",
};
const FALLBACK_LIGHT = {
  text: "#111418", muted: "#5b6470", border: "#dde2e7", surface: "#ffffff",
  surface2: "#eef1f4", accent: "#0e8f6e", p1: "#d9532e", p2: "#0e8f6e",
};

function isLight(): boolean {
  const forced = document.documentElement.getAttribute("data-theme");
  if (forced) return forced === "light";
  return !!window.matchMedia?.("(prefers-color-scheme: light)").matches;
}

function read(): ChartTokens {
  const FALLBACK = isLight() ? FALLBACK_LIGHT : FALLBACK_DARK;
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fb: string) => cs.getPropertyValue(name).trim() || fb;
  const p1 = v("--p1", FALLBACK.p1);
  const p2 = v("--p2", FALLBACK.p2);
  const p1t = v("--p1-text", p1);
  const p2t = v("--p2-text", p2);
  return {
    text: v("--text", FALLBACK.text),
    muted: v("--text-muted", FALLBACK.muted),
    border: v("--border", FALLBACK.border),
    surface: v("--surface", FALLBACK.surface),
    surface2: v("--surface-2", FALLBACK.surface2),
    accent: v("--accent", FALLBACK.accent),
    person: (i) => (i === 0 ? p1 : i === 1 ? p2 : colorOf(i)),
    personText: (i) => (i === 0 ? p1t : i === 1 ? p2t : colorOf(i)),
    fs: typeof window !== "undefined" && window.innerWidth < 480 ? 11 : 12,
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

/** Vertical area fill: color at 28% fading to transparent. */
export function gradient(color: string) {
  return {
    type: "linear" as const, x: 0, y: 0, x2: 0, y2: 1,
    colorStops: [{ offset: 0, color: alpha(color, 0.28) }, { offset: 1, color: alpha(color, 0) }],
  };
}

/** Mix two "#rrggbb" colors (t = share of b). Non-hex input returns a. */
export function mix(a: string, b: string, t: number): string {
  const pa = /^#([0-9a-f]{6})$/i.exec(a), pb = /^#([0-9a-f]{6})$/i.exec(b);
  if (!pa || !pb) return a;
  const x = parseInt(pa[1], 16), y = parseInt(pb[1], 16);
  const c = (sh: number) => Math.round(((x >> sh) & 255) * (1 - t) + ((y >> sh) & 255) * t);
  return `rgb(${c(16)}, ${c(8)}, ${c(0)})`;
}

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

/** Base options shared by all charts: transparent bg, themed text, soft grid, card-like tooltip. */
export function baseOption(tk: ChartTokens) {
  const still = reducedMotion();
  return {
    backgroundColor: "transparent",
    textStyle: { color: tk.muted, fontFamily: "inherit", fontSize: tk.fs },
    animation: !still,
    animationDuration: 600,
    animationDurationUpdate: 300,
    animationEasing: "cubicOut",
    tooltip: {
      backgroundColor: tk.surface,
      borderColor: tk.border,
      borderWidth: 1,
      padding: [8, 12],
      textStyle: { color: tk.text, fontSize: tk.fs + 1, fontFamily: "inherit" },
      extraCssText: "border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.25);font-variant-numeric:tabular-nums;",
      confine: true,
    },
  };
}

/** Shared axis look: no axis line, dashed faint grid, readable (>= 11px) labels. */
export function axisStyle(tk: ChartTokens) {
  return {
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: tk.muted, fontSize: tk.fs, hideOverlap: true },
    splitLine: { lineStyle: { color: tk.border, opacity: 0.35, type: "dashed" as const } },
  };
}

/** Axis without grid lines (category axes). */
export function catAxis(tk: ChartTokens) {
  return { ...axisStyle(tk), axisLine: { lineStyle: { color: tk.border } }, splitLine: { show: false } };
}

/** "2024-03" -> "мар 24" style short label. */
export function monthShort(key: string, lng: string): string {
  const [y, m] = key.split("-").map(Number);
  const mon = new Intl.DateTimeFormat(lng, { month: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 1))).replace(/\.$/, "");
  return `${mon} ${String(y).slice(-2)}`;
}

/**
 * Month category axis: category data is the full localized month (tooltip), the axis label is short.
 * `full` is fmtMonth from ../format (passed in to keep this module dependency-light).
 */
export function monthAxis(keys: string[], lng: string, full: (k: string, l: string) => string, tk: ChartTokens, boundaryGap = false) {
  const short = keys.map((k) => monthShort(k, lng));
  return {
    type: "category" as const,
    boundaryGap,
    data: keys.map((k) => full(k, lng)),
    ...catAxis(tk),
    axisLabel: { color: tk.muted, fontSize: tk.fs, hideOverlap: true, formatter: (_v: string, i: number) => short[i] },
  };
}

const MIN_COVERED_DAYS = 7;

/**
 * Month keys with enough observed days to be comparable. A first/last month that is covered by fewer than
 * 7 days (e.g. one day of September) is dropped: it would show a false spike or collapse.
 * `partial` lists kept months that are still incomplete (first or last).
 */
export function completeMonths(keys: string[], meta: { first_date: string; last_date: string }): { keys: string[]; partial: Set<string> } {
  const sorted = [...keys].sort();
  const partial = new Set<string>();
  const kept = sorted.filter((k) => {
    const [y, m] = k.split("-").map(Number);
    const dim = new Date(Date.UTC(y, m, 0)).getUTCDate();
    let from = 1, to = dim;
    if (meta.first_date.slice(0, 7) === k) from = Number(meta.first_date.slice(8, 10)) || 1;
    if (meta.last_date.slice(0, 7) === k) to = Number(meta.last_date.slice(8, 10)) || dim;
    const covered = to - from + 1;
    if (covered < MIN_COVERED_DAYS) return false;
    if (covered < dim - 1) partial.add(k);
    return true;
  });
  return { keys: kept, partial };
}
