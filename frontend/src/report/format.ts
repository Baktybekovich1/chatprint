import type { TFunction } from "i18next";

/** Human duration: `45 s`, `3 min`, `2 h 5 min`, `4 d 12 h`; null -> em dash. */
export function fmtDuration(sec: number | null, t: TFunction): string {
  if (sec == null) return "—";
  const s = Math.round(sec);
  if (s < 60) return t("report.duration.s", { n: s });
  const totalMin = Math.round(s / 60);
  if (totalMin < 60) return t("report.duration.min", { n: totalMin });
  if (totalMin >= 1440) {
    const d = Math.floor(totalMin / 1440);
    const h = Math.floor((totalMin % 1440) / 60);
    return h ? t("report.duration.dh", { d, h }) : t("report.duration.d", { n: d });
  }
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m ? t("report.duration.hm", { h, m }) : t("report.duration.h", { n: h });
}

export function fmtNumber(n: number, lng: string, maxFrac?: number): string {
  return new Intl.NumberFormat(lng, maxFrac == null ? undefined : { maximumFractionDigits: maxFrac }).format(n);
}

/** "YYYY-MM-DD" (or a full ISO moment) -> localized medium date; timezone-agnostic. */
export function fmtDate(iso: string, lng: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(lng, { dateStyle: "medium", timeZone: "UTC" }).format(
    new Date(Date.UTC(y, m - 1, d)),
  );
}

/** "2024-03" -> "March 2024". */
export function fmtMonth(month: string, lng: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat(lng, { month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, 1)))
    .replace(/\s*г\.$/, "");
}
