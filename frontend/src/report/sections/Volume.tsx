import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { fmtNumber } from "../format";
import { Card, Duel, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Volume({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const v = report.sections.volume;
  const metrics = ["messages", "words", "chars"] as const;
  const total = people.reduce((s, p) => s + (v.messages[p.pid] ?? 0), 0);
  return (
    <Section id="volume" title={t("report.sections.volume.title")}>
      <Card title={t("report.volume.avgWords")} hint={t("report.volume.avgWordsHint")}>
        <Duel
          people={people}
          values={people.map((p) => v.avg_words[p.pid] ?? 0)}
          format={(x) => fmtNumber(x ?? 0, i18n.language, 1)}
        />
      </Card>
      <Card title={t("report.volume.chart")}>
        {metrics.map((m) => (
          <div key={m} className="rp-metric">
            <div className="rp-hint">{t(`report.volume.${m}`)}</div>
            <Duel
              people={people}
              values={people.map((p) => v[m][p.pid] ?? 0)}
              format={(x) => fmtNumber(x ?? 0, i18n.language)}
            />
          </div>
        ))}
      </Card>
      <Card title={t("report.volume.share")}>
        <Chart
          label={t("report.volume.share")}
          height={220}
          build={(tk) => ({
            tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
            title: {
              text: fmtNumber(total, i18n.language),
              subtext: t("report.charts.total"),
              left: "center", top: "center", itemGap: 2,
              textStyle: { color: tk.text, fontSize: 34, fontWeight: 800 },
              subtextStyle: { color: tk.muted, fontSize: 12 },
            },
            series: [{
              type: "pie",
              radius: ["62%", "86%"],
              padAngle: 2,
              avoidLabelOverlap: true,
              itemStyle: { borderColor: tk.surface, borderWidth: 2, borderRadius: 10 },
              label: { show: false },
              labelLine: { show: false },
              emphasis: { scale: false },
              data: people.map((p) => ({
                name: p.name,
                value: v.messages[p.pid] ?? 0,
                itemStyle: { color: tk.person(p.index) },
              })),
            }],
          })}
        />
        <ul className="cp-donut-legend">
          {people.map((p) => (
            <li key={p.pid}>
              <span className="cp-donut-pct" style={{ color: p.index === 0 ? "var(--p1-text, var(--p1))" : p.index === 1 ? "var(--p2-text, var(--p2))" : p.color }}>
                {total ? fmtNumber(Math.round(((v.messages[p.pid] ?? 0) / total) * 100), i18n.language) : 0}%
              </span>
              <span className="cp-donut-name"><span className="rp-dot" style={{ background: p.color }} aria-hidden />{p.name}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}
