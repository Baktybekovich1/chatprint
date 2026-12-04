import type { Person } from "../people";
import type { Report } from "../types";

export interface SectionProps {
  report: Report;
  people: Person[];
}
