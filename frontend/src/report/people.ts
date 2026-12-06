import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import type { TFunction } from "i18next";
import type { Pid, Report } from "./types";

export interface Person {
  pid: Pid;
  name: string;
  /** CSS color (a theme variable for the first two participants). */
  color: string;
  /** Text-safe variant of `color` (AA contrast on the surface); use it for coloured TEXT. */
  text: string;
  index: number;
}

const MAX_NAME = 24;
// Colors for participants beyond the two themed ones.
const EXTRA = ["#e3b53c", "#3fae8c", "#b4638f", "#8a7a5c", "#6fa0a6", "#a69e91"];

export function colorOf(index: number): string {
  if (index === 0) return "var(--p1)";
  if (index === 1) return "var(--p2)";
  return EXTRA[(index - 2) % EXTRA.length];
}

/** Text-safe colour: package A defines --p1-text/--p2-text; falls back to the fill colour before that. */
export function textColorOf(index: number): string {
  if (index === 0) return "var(--p1-text, var(--p1))";
  if (index === 1) return "var(--p2-text, var(--p2))";
  return colorOf(index);
}

/** First letter/emoji of a name for avatars. */
export function initialOf(name: string): string {
  return (Array.from(name.trim())[0] ?? "?").toUpperCase();
}

function shorten(name: string): string {
  if (name.length <= MAX_NAME) return name;
  let cut = name.slice(0, MAX_NAME);
  const last = cut.charCodeAt(cut.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) cut = cut.slice(0, -1); // do not split an emoji
  return cut.trimEnd() + "…";
}

/** Pure version used by the hook: "#n" (hidden name) -> "Participant n"; long names are truncated. */
export function peopleOf(report: Pick<Report, "meta">, t: TFunction): Person[] {
  return report.meta.participants.map((p, index) => {
    const hidden = /^#(\d+)$/.exec(p.name);
    const name = hidden ? t("report.participant", { n: hidden[1] }) : shorten(p.name);
    return { pid: p.id, name, color: colorOf(index), text: textColorOf(index), index };
  });
}

export function usePeople(report: Pick<Report, "meta">): Person[] {
  const { t, i18n } = useTranslation();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => peopleOf(report, t), [report, t, i18n.language]);
}

/** Finds a participant by id; unknown ids get a neutral placeholder so sections never crash. */
export function personOf(people: Person[], pid: Pid): Person {
  return people.find((p) => p.pid === pid) ?? { pid, name: String(pid), color: "var(--text-muted)", text: "var(--text-muted)", index: people.length };
}
