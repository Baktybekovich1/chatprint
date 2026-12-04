import { render, screen } from "@testing-library/react";
import i18n from "../i18n";
import ReportView from "./ReportView";
import type { Report } from "./types";
import fixture from "../test/fixtures/report.json";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

const KEYS = ["overview", "volume", "initiative", "response", "activity", "night"];

function onlyFirst(report: any): Report {
  const strip = (o: any): any => {
    if (Array.isArray(o)) return o.map(strip);
    if (o && typeof o === "object") {
      return Object.fromEntries(
        Object.entries(o).filter(([k]) => k !== "user2").map(([k, v]) => [k, strip(v)]),
      );
    }
    return o;
  };
  const r = strip(report);
  r.meta.participants = report.meta.participants.slice(0, 1);
  return r;
}

test("renders all section headings from demo fixture", () => {
  render(<ReportView report={fixture as unknown as Report} mode="demo" />);
  for (const k of KEYS)
    expect(screen.getByRole("heading", { name: t(`report.sections.${k}.title`) })).toBeInTheDocument();
});

test("renders with a single participant", () => {
  render(<ReportView report={onlyFirst(fixture)} mode="owner" />);
  for (const k of KEYS)
    expect(screen.getByRole("heading", { name: t(`report.sections.${k}.title`) })).toBeInTheDocument();
});

test("renders with null medians and empty data", () => {
  const r: any = structuredClone(fixture);
  r.sections.response.median_sec.user1 = null;
  r.sections.response.p90_sec.user1 = null;
  r.sections.response.longest_ignore.user1 = null;
  r.sections.response.by_hour.user1 = Array(24).fill(null);
  r.sections.activity.calendar = {};
  r.sections.activity.monthly = {};
  r.sections.activity.busiest_day = null;
  r.sections.activity.longest_streak = null;
  render(<ReportView report={r} mode="public" />);
  expect(screen.getByRole("heading", { name: t("report.sections.response.title") })).toBeInTheDocument();
});
