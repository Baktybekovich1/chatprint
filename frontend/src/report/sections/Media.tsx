import { useTranslation } from "react-i18next";
import { fmtDuration, fmtNumber } from "../format";
import { Card, Legend, PeopleColumns, Section, Tile, TopList } from "../ui";
import type { SectionProps } from "./types";

const GRID = [
  ["photos", "🖼️"], ["videos", "🎬"], ["gifs", "🎞️"], ["files", "📎"], ["locations", "📍"],
  ["polls", "📊"], ["stickers", "🌟"], ["links", "🔗"], ["forwarded", "↪️"],
] as const;

export default function Media({ report, people }: SectionProps) {
  const { t, i18n } = useTranslation();
  const m = report.sections.media;
  const n = (x: number | null | undefined) => fmtNumber(x ?? 0, i18n.language);
  const empty = t("report.media.empty");
  const timed = [["voice", "🎙️"], ["video_notes", "⭕"]] as const;
  return (
    <Section id="media" title={t("report.sections.media.title")}>
      <Card title={t("report.media.grid")}>
        <Legend people={people} />
        <div className="rp-tiles">
          {GRID.map(([k, icon]) => (
            <Tile key={k} icon={icon} label={t(`report.media.${k}`)}>
              <div className="rp-nums">
                {people.map((p) => <span key={p.pid} style={{ color: p.color }}>{Array.from(p.name)[0]} {n(m[k][p.pid])}</span>)}
              </div>
            </Tile>
          ))}
        </div>
      </Card>
      <div className="rp-grid-2">
        {timed.map(([k, icon]) => (
          <Card key={k} title={`${icon} ${t(k === "voice" ? "report.media.voice" : "report.media.videoNotes")}`}>
            <PeopleColumns people={people}>
              {(p) => {
                const v = m[k][p.pid];
                return (
                  <div className="big-number rp-tile-value" style={{ color: p.color }}>
                    {t("report.media.countDuration", { num: n(v?.count), duration: fmtDuration(v?.seconds ?? 0, t) })}
                  </div>
                );
              }}
            </PeopleColumns>
          </Card>
        ))}
      </div>
      <Card title={t("report.media.topStickers")}>
        <PeopleColumns people={people}>
          {(p) => <TopList items={m.top_stickers[p.pid]} empty={empty} />}
        </PeopleColumns>
      </Card>
      <div className="rp-grid-2">
        <Card title={t("report.media.domains")}>
          <PeopleColumns people={people}>
            {(p) => <TopList items={m.link_domains[p.pid]} empty={empty} />}
          </PeopleColumns>
        </Card>
        <Card title={t("report.media.sources")}>
          <PeopleColumns people={people}>
            {(p) => <TopList items={m.forwarded_sources[p.pid]} empty={empty} />}
          </PeopleColumns>
        </Card>
      </div>
    </Section>
  );
}
