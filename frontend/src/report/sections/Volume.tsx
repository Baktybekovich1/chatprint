import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { fmtNumber } from "../format";
import { Card, Duel, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Volume({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const v = report.sections.volume;
  const metrics = ["messages", "words", "chars"] as const;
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
          height={260}
          build={(tk) => ({
            tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
            series: [{
              type: "pie",
              radius: ["52%", "76%"],
              avoidLabelOverlap: true,
              itemStyle: { borderColor: tk.surface, borderWidth: 3, borderRadius: 8 },
              label: { color: tk.text, formatter: "{b}\n{d}%" },
              data: people.map((p) => ({
                name: p.name,
                value: v.messages[p.pid] ?? 0,
                itemStyle: { color: tk.person(p.index) },
              })),
            }],
          })}
        />
      </Card>
    </Section>
  );
}
