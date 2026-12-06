import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { fmtNumber } from "../format";
import { Card, Duel, Section } from "../ui";
import type { SectionProps } from "./types";

export default function Volume({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const v = report.sections.volume;
  const metrics = ["messages", "words", "chars"] as const;
  const shownTotal = people.reduce((s, p) => s + (v.messages[p.pid] ?? 0), 0);
  // In a big group the hidden members' messages form an "others" slice.
  const others = Math.max(0, report.meta.message_count - shownTotal);
  const total = shownTotal + (report.meta.kind === "group" ? others : 0);
  const slices = [
    ...people.map((p) => ({ key: p.pid, name: p.name, value: v.messages[p.pid] ?? 0, color: p.color, text: p.text, index: p.index as number | null })),
    ...(report.meta.kind === "group" && others > 0
      ? [{ key: "_others", name: t("report.group.others"), value: others, color: "var(--text-muted)", text: "var(--text-muted)", index: null }]
      : []),
  ];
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
              data: slices.map((x) => ({
                name: x.name,
                value: x.value,
                itemStyle: { color: x.index == null ? tk.muted : tk.person(x.index) },
              })),
            }],
          })}
        />
        <ul className="cp-donut-legend">
          {slices.map((x) => (
            <li key={x.key}>
              <span className="cp-donut-pct" style={{ color: x.text }}>
                {total ? fmtNumber(Math.round((x.value / total) * 100), i18n.language) : 0}%
              </span>
              <span className="cp-donut-name"><span className="rp-dot" style={{ background: x.color }} aria-hidden />{x.name}</span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}
