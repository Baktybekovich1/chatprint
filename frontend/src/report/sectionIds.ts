/** Section ids in display order (DOM id is `sec-<id>`); shared by the TOC, ReportView and Section numbering. */
export const SECTION_IDS = [
  "overview", "volume", "initiative", "response", "activity", "night", "words", "contagious",
  "emoji", "affection", "media", "calls", "reactions", "dynamics", "records", "awards",
] as const;
export type SectionId = (typeof SECTION_IDS)[number];

/** i18n key of each section title (`emoji` is titled `emojiLaughter`). */
export const SECTION_TITLE_KEY: Record<SectionId, string> = {
  overview: "overview", volume: "volume", initiative: "initiative", response: "response",
  activity: "activity", night: "night", words: "words", contagious: "contagious",
  emoji: "emojiLaughter", affection: "affection", media: "media", calls: "calls",
  reactions: "reactions", dynamics: "dynamics", records: "records", awards: "awards",
};
