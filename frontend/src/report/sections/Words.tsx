import { useState } from "react";
import { useTranslation } from "react-i18next";
import Chart from "../Chart";
import { axisStyle } from "../chartTheme";
import { fmtNumber } from "../format";
import { Card, Duel, Legend, PeopleColumns, Section, TopList } from "../ui";
import type { SectionProps } from "./types";

const TOP_COLLAPSED = 15;
const TOP_EXPANDED = 50;

export default function Words({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const w = report.sections.words;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  const [expanded, setExpanded] = useState(false);
  const [showProfanity, setShowProfanity] = useState(false);
  const wordKeys = Object.keys(w.monthly_top ?? {});
  const [picked, setPicked] = useState<string | null>(null);
  const word = picked && wordKeys.includes(picked) ? picked : wordKeys[0];
  const limit = expanded ? TOP_EXPANDED : TOP_COLLAPSED;
  const series = word ? w.monthly_top[word] : {};
  const months = Object.keys(series).sort();

  return (
    <Section id="words" title={t("report.sections.words.title")}>
      <Card title={t("report.words.top")}>
        <div className="rp-cols">
          {people.map((p) => {
            const items = (w.top[p.pid] ?? []).slice(0, limit);
            return (
              <div className="rp-col" key={p.pid}>
                <div className="rp-duel-name"><span className="rp-dot" style={{ background: p.color }} aria-hidden />{p.name}</div>
                {items.length ? (
                  <Chart
                    label={`${t("report.words.top")}: ${p.name}`}
                    height={items.length * 24 + 16}
                    build={(tk) => ({
                      tooltip: { trigger: "axis", axisPointer: { type: "shadow" }, valueFormatter: (x: number) => t("report.words.times", { n: x }) },
                      grid: { left: 4, right: 36, top: 4, bottom: 4, containLabel: true },
                      xAxis: { type: "value", show: false },
                      yAxis: { type: "category", inverse: true, data: items.map(([k]) => k), ...axisStyle(tk), splitLine: { show: false }, axisLabel: { color: tk.text, interval: 0 } },
                      series: [{
                        type: "bar",
                        barCategoryGap: "25%",
                        itemStyle: { color: tk.person(p.index), borderRadius: [0, 6, 6, 0] },
                        label: { show: true, position: "right", color: tk.muted },
                        data: items.map(([, c]) => c),
                      }],
                    })}
                  />
                ) : <p className="rp-hint">{t("report.words.empty")}</p>}
              </div>
            );
          })}
        </div>
        <button type="button" className="rp-linkbtn" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? t("report.words.showLess") : t("report.words.showMore")}
        </button>
      </Card>

      <Card title={t("report.words.unique")} hint={t("report.words.uniqueHint")}>
        <PeopleColumns people={people}>
          {(p) => {
            const items = w.unique[p.pid] ?? [];
            if (!items.length) return <p className="rp-hint">{t("report.words.empty")}</p>;
            const max = Math.max(...items.map(([, c]) => c));
            const min = Math.min(...items.map(([, c]) => c));
            return (
              <div className="rp-cloud" aria-label={t("report.words.cloudFor", { name: p.name })}>
                {items.map(([k, c]) => {
                  const scale = max > min ? (c - min) / (max - min) : 0.5;
                  return <span key={k} style={{ color: p.color, fontSize: `${(0.9 + scale * 1.1).toFixed(2)}rem` }}>{k}</span>;
                })}
              </div>
            );
          }}
        </PeopleColumns>
      </Card>

      <div className="rp-grid-2">
        <Card title={t("report.words.vocabulary")} hint={t("report.words.vocabularyHint")}>
          <Duel people={people} values={people.map((p) => w.vocabulary[p.pid] ?? 0)} format={n} />
        </Card>
        <Card title={t("report.words.questions")}>
          <Duel people={people} values={people.map((p) => w.questions[p.pid] ?? 0)} format={n} />
        </Card>
      </div>

      <Card title={t("report.words.phrases")}>
        <PeopleColumns people={people}>
          {(p) => <TopList items={w.phrases[p.pid]} empty={t("report.words.empty")} limit={10} />}
        </PeopleColumns>
      </Card>

      <Card title={t("report.words.profanity")} hint={t("report.words.profanityHint")}>
        <button type="button" className="rp-linkbtn" aria-expanded={showProfanity} onClick={() => setShowProfanity((v) => !v)}>
          {showProfanity ? t("report.words.profanityHide") : t("report.words.profanityShow")}
        </button>
        {showProfanity && (
          <Duel people={people} values={people.map((p) => w.profanity[p.pid] ?? 0)} format={n} />
        )}
      </Card>

      {word && (
        <Card title={t("report.words.wordTime")}>
          <label>
            <span className="rp-hint">{t("report.words.wordPick")} </span>
            <select className="rp-select" value={word} onChange={(e) => setPicked(e.target.value)}>
              {wordKeys.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
          </label>
          <Legend people={people} />
          <Chart
            label={t("report.words.wordTime")}
            height={240}
            minWidth={months.length > 12 ? months.length * 40 : undefined}
            build={(tk) => ({
              tooltip: { trigger: "axis" },
              grid: { left: 8, right: 16, top: 16, bottom: 8, containLabel: true },
              xAxis: { type: "category", data: months, boundaryGap: false, ...axisStyle(tk), splitLine: { show: false } },
              yAxis: { type: "value", minInterval: 1, ...axisStyle(tk) },
              series: people.map((p) => ({
                name: p.name,
                type: "line",
                smooth: true,
                lineStyle: { width: 3, color: tk.person(p.index) },
                itemStyle: { color: tk.person(p.index) },
                data: months.map((m) => series[m]?.[p.pid] ?? 0),
              })),
            })}
          />
        </Card>
      )}
    </Section>
  );
}
