import { useTranslation } from "react-i18next";
import { fmtDuration, fmtNumber } from "../format";
import { personOf } from "../people";
import { Card, Section } from "../ui";
import type { SectionProps } from "./types";

export const AWARD_ICONS: Record<string, string> = {
  chatterbox: "💬", initiator: "🚀", speedrunner: "⚡", night_owl: "🦉", voice_king: "🎙️",
  reply_master: "↩️", emoji_lord: "😎", laugh_maker: "😂", sweetheart: "💖", caller: "📞",
};

export default function Awards({ report, people, onExport }: SectionProps) {
  const { t, i18n } = useTranslation();
  const awards = report.sections.awards ?? [];
  const fmt = (key: string, v: number) => (key === "speedrunner" ? fmtDuration(v, t) : fmtNumber(v, i18n.language));
  return (
    <Section id="awards" title={t("report.sections.awards.title")}>
      {awards.length === 0 ? (
        <Card><p className="rp-empty">{t("report.awards.empty")}</p></Card>
      ) : (
        <div className="rp-grid-2">
          {awards.map((a) => {
            const desc = t(`awards.${a.key}.desc`, { defaultValue: "" });
            const winner = a.winner != null ? personOf(people, a.winner) : null;
            return (
              <Card key={a.key}>
                <div className="rp-award">
                  <div className="rp-award-icon" aria-hidden>{AWARD_ICONS[a.key] ?? "🏆"}</div>
                  <div className="rp-award-title">{t(`awards.${a.key}.title`, { defaultValue: a.key })}</div>
                  {desc && <div className="rp-hint">{desc}</div>}
                  {winner ? (
                    <>
                      <div className="rp-award-winner" style={{ color: winner.color }}>{winner.name}</div>
                      {a.value != null && <div className="big-number rp-tile-value">{fmt(a.key, a.value)}</div>}
                    </>
                  ) : (
                    <div className="rp-award-winner">{t("report.awards.tie")}</div>
                  )}
                  {onExport && (
                    <button type="button" className="btn rp-dl" onClick={() => onExport({ award: a.key }, `chatprint-${a.key}.png`)}>
                      {t("share.downloadAward")}
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Section>
  );
}
