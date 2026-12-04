import { useTranslation } from "react-i18next";
import { fmtDate, fmtDuration, fmtNumber } from "../format";
import { Section, Tile } from "../ui";
import type { SectionProps } from "./types";

export default function Records({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const r = report.sections.records;
  const lng = i18n.language;
  const ls = r.longest_session;
  const peak = r.peak_hour;
  const peakDate = peak?.hour_start ? new Date(peak.hour_start.length === 10 ? peak.hour_start + "T00:00:00" : peak.hour_start) : null;
  return (
    <Section id="records" title={t("report.sections.records.title")}>
      <div className="rp-tiles">
        {ls && (
          <Tile
            icon="⏳"
            label={t("report.records.session")}
            value={t("report.records.sessionValue", { n: fmtNumber(ls.messages, lng) })}
            hint={t("report.records.sessionHint", { duration: fmtDuration(ls.minutes * 60, t), date: fmtDate(ls.start, lng) })}
          />
        )}
        {people.map((p) => {
          const m = r.longest_message?.[p.pid];
          return (
            <Tile
              key={p.pid}
              icon="📜"
              label={`${t("report.records.message")} · ${p.name}`}
              value={m ? <span style={{ color: p.color }}>{t("report.records.messageValue", { n: fmtNumber(m.words, lng) })}</span> : "—"}
              hint={m ? fmtDate(m.date, lng) : undefined}
            />
          );
        })}
        {peak && peakDate && !Number.isNaN(peakDate.getTime()) && (
          <Tile
            icon="🔥"
            label={t("report.records.peak")}
            value={t("report.records.peakValue", { n: fmtNumber(peak.count, lng) })}
            hint={t("report.records.peakHint", {
              date: fmtDate(peak.hour_start, lng),
              time: `${String(peakDate.getHours()).padStart(2, "0")}:00`,
            })}
          />
        )}
      </div>
    </Section>
  );
}
