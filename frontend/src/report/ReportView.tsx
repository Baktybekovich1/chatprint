import { useTranslation } from "react-i18next";
import "./report.css";
import { fmtDate, fmtNumber } from "./format";
import { usePeople } from "./people";
import Activity from "./sections/Activity";
import Initiative from "./sections/Initiative";
import Night from "./sections/Night";
import Overview from "./sections/Overview";
import Response from "./sections/Response";
import Volume from "./sections/Volume";
import type { Report } from "./types";

export type ReportMode = "owner" | "public" | "demo";

// Section order follows spec section 8; later tasks append the remaining sections.
const SECTIONS = [
  { key: "overview", C: Overview },
  { key: "volume", C: Volume },
  { key: "initiative", C: Initiative },
  { key: "response", C: Response },
  { key: "activity", C: Activity },
  { key: "night", C: Night },
] as const;

export default function ReportView({ report, mode }: { report: Report; mode: ReportMode }) {
  const { t, i18n } = useTranslation();
  const people = usePeople(report);
  const { meta } = report;
  return (
    <article className="report" data-mode={mode}>
      <header className="rp-hero">
        <h1 className="rp-title">
          {people.map((p, i) => (
            <span key={p.pid}>
              {i > 0 && <span className="rp-amp"> &amp; </span>}
              <span style={{ color: p.color }}>{p.name}</span>
            </span>
          ))}
        </h1>
        <p className="rp-period">
          {fmtDate(meta.first_date, i18n.language)} — {fmtDate(meta.last_date, i18n.language)}
          <span className="rp-sep"> · </span>
          {fmtNumber(meta.message_count, i18n.language)} {t("report.stats.messages").toLowerCase()}
        </p>
      </header>
      <nav className="rp-toc" aria-label={t("report.toc")}>
        {SECTIONS.map(({ key }) => (
          <a key={key} href={`#sec-${key}`}>{t(`report.sections.${key}.title`)}</a>
        ))}
      </nav>
      {SECTIONS.map(({ key, C }) => (
        <C key={key} report={report} people={people} />
      ))}
    </article>
  );
}
