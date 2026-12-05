import { useTranslation } from "react-i18next";
import { fmtDate, fmtNumber } from "../format";
import { Card, PeopleColumns, Section, Stat, TopList } from "../ui";
import GroupedBar from "./GroupedBar";
import type { SectionProps } from "./types";

export default function ReactionsReplies({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const r = report.sections.reactions;
  const rp = report.sections.replies;
  const thread = rp.longest_thread;
  return (
    <Section id="reactions" title={t("report.sections.reactions.title")}>
      <Card title={t("report.reactions.chart")}>
        <GroupedBar
          people={people}
          label={t("report.reactions.chart")}
          categories={[t("report.reactions.given"), t("report.reactions.received")]}
          value={(pid, i) => (i === 0 ? r.given[pid] : r.received[pid]) ?? 0}
        />
      </Card>
      <Card title={t("report.reactions.top")}>
        <PeopleColumns people={people}>
          {(p) => <TopList items={r.top[p.pid]} empty={t("report.reactions.empty")} />}
        </PeopleColumns>
      </Card>
      <Card title={t("report.reactions.repliesChart")}>
        <GroupedBar
          people={people}
          label={t("report.reactions.repliesChart")}
          categories={[t("report.reactions.repliesMade"), t("report.reactions.repliesReceived")]}
          value={(pid, i) => (i === 0 ? rp.made[pid] : rp.received[pid]) ?? 0}
        />
      </Card>
      <Card title={t("report.reactions.thread")}>
        <Stat
          value={thread ? t("report.reactions.threadValue", { n: fmtNumber(thread.length, i18n.language) }) : "—"}
          label={t("report.reactions.thread")}
          hint={thread ? t("report.reactions.threadHint", { date: fmtDate(thread.date, i18n.language) }) : undefined}
        />
      </Card>
    </Section>
  );
}
