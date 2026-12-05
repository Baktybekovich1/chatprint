import { useState, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { fmtDuration, fmtNumber } from "../format";
import { personOf } from "../people";
import { Card, Section, ShowMore } from "../ui";
import type { SectionProps } from "./types";

export const AWARD_ICONS: Record<string, string> = {
  chatterbox: "💬", initiator: "🚀", speedrunner: "⚡", night_owl: "🦉", voice_king: "🎙️",
  reply_master: "↩️", emoji_lord: "😎", laugh_maker: "😂", sweetheart: "💖", caller: "📞",
};

const AWARDS_SHOWN = 6;

export default function Awards({ report, people, onExport }: SectionProps) {
  const { t, i18n } = useTranslation();
  const all = report.sections.awards ?? [];
  const [open, setOpen] = useState(false);
  const awards = open ? all : all.slice(0, AWARDS_SHOWN);
  const fmt = (key: string, v: number) => (key === "speedrunner" ? fmtDuration(v, t) : fmtNumber(v, i18n.language));
  return (
    <Section id="awards" title={t("report.sections.awards.title")}>
      {all.length === 0 ? (
        <Card><p className="rp-empty">{t("report.awards.empty")}</p></Card>
      ) : (
        <>
          <div className="rp-awards">
            {awards.map((a) => {
              const desc = t(`awards.${a.key}.desc`, { defaultValue: "" });
              const winner = a.winner != null ? personOf(people, a.winner) : null;
              return (
                <div className="rp-award-card" key={a.key} style={winner ? ({ "--pc": winner.color } as CSSProperties) : undefined}>
                  <div className="rp-award-icon" aria-hidden>{AWARD_ICONS[a.key] ?? "🏆"}</div>
                  <h3 className="rp-award-title">{t(`awards.${a.key}.title`, { defaultValue: a.key })}</h3>
                  {winner ? (
                    <>
                      <div className="rp-award-winner" style={{ color: winner.text }}>{winner.name}</div>
                      {a.value != null && <div className="rp-award-value">{fmt(a.key, a.value)}</div>}
                    </>
                  ) : (
                    <div className="rp-award-winner">{t("report.awards.tie")}</div>
                  )}
                  {desc && <div className="rp-hint">{desc}</div>}
                  {onExport && (
                    <button type="button" className="btn rp-dl" onClick={() => onExport({ award: a.key }, `chatprint-${a.key}.png`)}>
                      {t("share.downloadAward")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
          <ShowMore total={all.length} shown={AWARDS_SHOWN} expanded={open} onToggle={() => setOpen((v) => !v)} />
        </>
      )}
    </Section>
  );
}
