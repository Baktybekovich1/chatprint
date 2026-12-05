import { useState } from "react";
import { useTranslation } from "react-i18next";
import { fmtDate } from "../format";
import { personOf } from "../people";
import { Card, Section, ShowMore } from "../ui";
import type { SectionProps } from "./types";

const SHOWN = 4;

export default function Contagious({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const all = report.sections.contagious ?? [];
  const [open, setOpen] = useState(false);
  const list = open ? all : all.slice(0, SHOWN);
  return (
    <Section id="contagious" title={t("report.sections.contagious.title")}>
      {all.length === 0 ? (
        <Card><p className="rp-empty">{t("report.contagious.empty")}</p></Card>
      ) : (
        <>
          <p className="rp-hint">{t("report.contagious.hint")}</p>
          <div className="rp-grid-2">
            {list.map((c) => {
              const o = personOf(people, c.origin);
              const a = personOf(people, c.adopter);
              const total = c.origin_uses_before + c.adopter_uses;
              const before = total ? (c.origin_uses_before / total) * 100 : 50;
              return (
                <Card key={c.word}>
                  <div className="rp-contagion">
                    <div className="rp-contagion-word">{c.word}</div>
                    <div>
                      <span style={{ color: o.text, fontWeight: 700 }}>{o.name}</span>
                      {" → "}
                      <span style={{ color: a.text, fontWeight: 700 }}>{a.name}</span>
                    </div>
                    <div className="rp-hint">
                      {t("report.contagious.firstUse", { date: fmtDate(c.origin_first, i18n.language) })}
                      {" · "}
                      {t("report.contagious.adopted", { date: fmtDate(c.adopter_first, i18n.language) })}
                    </div>
                    <div className="rp-strip" aria-hidden>
                      <span style={{ width: `${before}%`, background: o.color }} />
                      <span style={{ width: `${100 - before}%`, background: a.color }} />
                    </div>
                    <div className="rp-strip-labels">
                      <span>{t("report.contagious.before", { n: c.origin_uses_before })}</span>
                      <span>{t("report.contagious.after", { n: c.adopter_uses })}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <ShowMore total={all.length} shown={SHOWN} expanded={open} onToggle={() => setOpen((v) => !v)} />
        </>
      )}
    </Section>
  );
}
