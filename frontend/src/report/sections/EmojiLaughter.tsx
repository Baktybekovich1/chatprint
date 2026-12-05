import { useTranslation } from "react-i18next";
import { fmtNumber } from "../format";
import { Card, Duel, PeopleColumns, Section } from "../ui";
import GroupedBar from "./GroupedBar";
import type { SectionProps } from "./types";

export default function EmojiLaughter({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const e = report.sections.emoji;
  const l = report.sections.laughter;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  return (
    <Section id="emoji" title={t("report.sections.emojiLaughter.title")}>
      <Card title={t("report.emoji.total")}>
        <Duel people={people} values={people.map((p) => e.total[p.pid] ?? 0)} format={n} />
      </Card>
      <Card title={t("report.emoji.top")}>
        <PeopleColumns people={people}>
          {(p) => {
            const items = e.top[p.pid] ?? [];
            if (!items.length) return <p className="rp-hint">{t("report.emoji.empty")}</p>;
            return (
              <div className="rp-emoji-grid">
                {items.map(([k, c]) => (
                  <div className="rp-emoji" key={k}><b>{k}</b><small>{n(c)}</small></div>
                ))}
              </div>
            );
          }}
        </PeopleColumns>
      </Card>
      <Card title={t("report.emoji.laughChart")}>
        <GroupedBar
          people={people}
          label={t("report.emoji.laughChart")}
          categories={[t("report.emoji.laughs"), t("report.emoji.madeLaugh")]}
          value={(pid, i) => (i === 0 ? l.laughs[pid] : l.made_laugh[pid]) ?? 0}
        />
      </Card>
    </Section>
  );
}
