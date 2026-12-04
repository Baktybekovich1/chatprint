import type { Person } from "../people";
import type { StoryKind } from "../../share/StoryCard";
import type { Report } from "../types";

export interface SectionProps {
  report: Report;
  people: Person[];
  /** Present in owner/demo modes: renders a story card and downloads it as a PNG. */
  onExport?: (kind: StoryKind, filename: string) => void;
}
