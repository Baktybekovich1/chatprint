import { useTranslation } from "react-i18next";
import { useMemo, type ReactNode } from "react";
import "./report.css";
import { fmtDate, fmtNumber } from "./format";
import Toc, { ToTop } from "./Toc";
import { Avatar, SectionOrder } from "./ui";
import { visibleSections } from "./sectionIds";
import Interactions from "./sections/Interactions";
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

// Display order is SECTION_IDS (spec section 8); this maps each id to its component.
const COMPONENTS = {
  overview: Overview, volume: Volume, initiative: Initiative, response: Response, activity: Activity,
  night: Night, words: Words, contagious: Contagious, emoji: EmojiLaughter, affection: AffectionStyle,
  media: Media, calls: Calls, reactions: ReactionsReplies, interactions: Interactions, dynamics: Dynamics, records: Records, awards: Awards,
} as const;

export default function ReportView({ report, mode, afterHero }: { report: Report; mode: ReportMode; afterHero?: ReactNode }) {
  const { t, i18n } = useTranslation();
  const people = usePeople(report);
  const story = useStoryExport(report);
  const { meta } = report;
  const lng = i18n.language;
  const calls = Object.values(report.sections.calls?.initiated ?? {}).reduce((a, b) => a + b, 0);
  const perDay = meta.days_span > 0 ? Math.round(meta.message_count / meta.days_span) : null;
  const onExport = mode === "public" ? undefined : story.exportStory;
  const group = meta.kind === "group";
  const ids = useMemo(() => visibleSections(meta), [meta]);
  const total = meta.participants_total ?? people.length;
  const extra = total - Math.min(people.length, 5);
  return (
    <article className="report" data-mode={mode}>
      <header className="rp-hero">
        <div className="rp-avatars" role="img" aria-label={t("report.hero.avatarsLabel")}>
          {people.slice(0, group ? 5 : 4).map((p) => <Avatar key={p.pid} person={p} />)}
          {group && extra > 0 && <span className="rp-avatar rp-avatar-more">+{fmtNumber(extra, lng)}</span>}
        </div>
        {group ? (
          <h1 className="rp-title">{meta.chat_name || t("report.group.untitled")}</h1>
        ) : (
          <h1 className="rp-title">
            {people.map((p, i) => (
              <span key={p.pid}>
                {i > 0 && <span className="rp-amp"> &amp; </span>}
                <span style={{ color: p.text }}>{p.name}</span>
              </span>
            ))}
          </h1>
        )}
        <div className="rp-hero-big">
          <div className="rp-hero-num">{fmtNumber(meta.message_count, lng)}</div>
          <div className="rp-hero-label">{t("report.stats.messages").toLowerCase()}</div>
        </div>
        <p className="rp-period">{fmtDate(meta.first_date, lng)} — {fmtDate(meta.last_date, lng)}</p>
        <dl className="rp-facts">
          <div><dt>{t("report.stats.days")}</dt><dd>{fmtNumber(meta.days_span, lng)}</dd></div>
          {group
            ? <div><dt>{t("report.group.members")}</dt><dd>{fmtNumber(total, lng)}</dd></div>
            : <div><dt>{t("report.stats.calls")}</dt><dd>{fmtNumber(calls, lng)}</dd></div>}
          {perDay != null && <div><dt>{t("report.hero.perDay")}</dt><dd>{fmtNumber(perDay, lng)}</dd></div>}
        </dl>
        {onExport && (
          <button type="button" className="btn btn-primary rp-hero-btn" onClick={() => onExport("summary", "chatprint-summary.png")}>
            {t("share.downloadSummary")}
          </button>
        )}
      </header>
      {afterHero}
      {group && total > people.length && (
        <p className="rp-hint rp-group-note">{t("report.group.shownNote", { shown: people.length, total })}</p>
      )}
      <Toc ids={ids} />
      <SectionOrder.Provider value={ids}>
        {ids.map((id) => {
          const C = COMPONENTS[id];
          return <C key={id} report={report} people={people} onExport={onExport} />;
        })}
      </SectionOrder.Provider>
      <ToTop />
      {story.host}
    </article>
  );
}
