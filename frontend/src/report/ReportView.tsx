import { useTranslation } from "react-i18next";
import "./report.css";
import { fmtDate, fmtNumber } from "./format";
import { usePeople } from "./people";
import Words from "./sections/Words";
import Contagious from "./sections/Contagious";
import EmojiLaughter from "./sections/EmojiLaughter";
import AffectionStyle from "./sections/AffectionStyle";
import Media from "./sections/Media";
import Calls from "./sections/Calls";
import ReactionsReplies from "./sections/ReactionsReplies";
import Dynamics from "./sections/Dynamics";
import Records from "./sections/Records";
import Awards from "./sections/Awards";
import Activity from "./sections/Activity";
import Initiative from "./sections/Initiative";
import Night from "./sections/Night";
import Overview from "./sections/Overview";
import Response from "./sections/Response";
import Volume from "./sections/Volume";
import { useStoryExport } from "../share/useStoryExport";
import type { Report } from "./types";

export type ReportMode = "owner" | "public" | "demo";

// Section order follows spec section 8.
const SECTIONS = [
  { key: "overview", C: Overview },
  { key: "volume", C: Volume },
  { key: "initiative", C: Initiative },
  { key: "response", C: Response },
  { key: "activity", C: Activity },
  { key: "night", C: Night },
  { key: "words", C: Words },
  { key: "contagious", C: Contagious },
  { key: "emojiLaughter", C: EmojiLaughter },
  { key: "affection", C: AffectionStyle },
  { key: "media", C: Media },
  { key: "calls", C: Calls },
  { key: "reactions", C: ReactionsReplies },
  { key: "dynamics", C: Dynamics },
  { key: "records", C: Records },
  { key: "awards", C: Awards },
] as const;

export default function ReportView({ report, mode }: { report: Report; mode: ReportMode }) {
  const { t, i18n } = useTranslation();
  const people = usePeople(report);
  const story = useStoryExport(report);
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
        <C key={key} report={report} people={people} onExport={mode === "public" ? undefined : story.exportStory} />
      ))}
      {story.host}
    </article>
  );
}
