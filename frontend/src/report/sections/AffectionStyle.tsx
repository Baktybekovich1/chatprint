import { useTranslation } from "react-i18next";
import { fmtDate, fmtNumber } from "../format";
import { Card, PeopleColumns, Section } from "../ui";
import GroupedBar from "./GroupedBar";
import type { SectionProps } from "./types";

const WARM = ["love", "miss", "thanks", "sorry", "tender"] as const;
const STYLE = ["caps", "exclaim", "ellipsis", "brackets", "edited"] as const;

export default function AffectionStyle({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const a = report.sections.affection;
  const s = report.sections.style;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  return (
    <Section id="affection" title={t("report.sections.affection.title")}>
      <Card title={t("report.affection.cards")}>
        <PeopleColumns people={people}>
          {(p) => {
            const first = a.first_love[p.pid];
            return (
              <>
                <div className="rp-tiles">
                  {WARM.map((k) => (
                    <div className="rp-tile" key={k}>
                      <div className="rp-tile-label">{t(`report.affection.${k}`)}</div>
                      <div className="big-number rp-tile-value" style={{ color: p.color }}>{n(a[k][p.pid])}</div>
                    </div>
                  ))}
                </div>
                <div className="rp-hint">
                  {t("report.affection.firstLove")}: {first ? fmtDate(first, i18n.language) : t("report.affection.noFirstLove")}
                </div>
              </>
            );
          }}
        </PeopleColumns>
      </Card>
      <Card title={t("report.affection.style")}>
        <GroupedBar
          people={people}
          label={t("report.affection.style")}
          categories={STYLE.map((k) => t(`report.affection.${k}`))}
          value={(pid, i) => s[STYLE[i]][pid] ?? 0}
          height={280}
        />
      </Card>
    </Section>
  );
}
