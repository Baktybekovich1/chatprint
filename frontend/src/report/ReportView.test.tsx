import { fireEvent, render, screen } from "@testing-library/react";
import i18n from "../i18n";
import ReportView from "./ReportView";
import { Duration } from "./ui";
import type { Report } from "./types";
import fixture from "../test/fixtures/report.json";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

const KEYS = ["overview", "volume", "initiative", "response", "activity", "night",
  "words", "contagious", "emojiLaughter", "affection", "media", "calls", "reactions", "dynamics", "records", "awards"];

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

test("calls without any initiated call show the empty text", () => {
  const r: any = structuredClone(fixture);
  r.sections.calls = { initiated: { user1: 0, user2: 0 }, outcomes: {}, total_seconds: 0, avg_seconds: 0, longest: null, monthly: {} };
  render(<ReportView report={r} mode="owner" />);
  expect(screen.getByText(t("report.calls.empty"))).toBeInTheDocument();
});

test("no contagious words shows the empty state", () => {
  const r: any = structuredClone(fixture);
  r.sections.contagious = [];
  render(<ReportView report={r} mode="owner" />);
  expect(screen.getByText(t("report.contagious.empty"))).toBeInTheDocument();
});

test("award without a winner shows the tie text", () => {
  const r: any = structuredClone(fixture);
  r.sections.awards = [{ key: "chatterbox", winner: null, value: null }];
  render(<ReportView report={r} mode="owner" />);
  expect(screen.getByText(t("report.awards.tie"))).toBeInTheDocument();
});

test("empty lists and nulls do not crash the new sections", () => {
  const r: any = structuredClone(fixture);
  const s = r.sections;
  s.dynamics.pauses = []; s.dynamics.first_message = null;
  s.calls.longest = null; s.replies.longest_thread = null;
  s.reactions.top = {}; s.emoji.top = {}; s.media.top_stickers = {};
  s.awards = [];
  render(<ReportView report={r} mode="owner" />);
  expect(screen.getByRole("heading", { name: t("report.sections.dynamics.title") })).toBeInTheDocument();
});

test("media grid labels per-person numbers with participant names", () => {
  render(<ReportView report={fixture as unknown as Report} mode="owner" />);
  const media = document.getElementById("sec-media")!;
  const grid = media.querySelector(".rp-tiles")!.closest(".rp-card")!;
  expect(grid.textContent).toContain("Бакыт");
  expect(grid.textContent).toContain("Айгуль");
  expect(grid.querySelector(".rp-nums")!.textContent).toMatch(/Б\s*\d/);
});

test("TOC links every section and the hero shows the headline number", () => {
  render(<ReportView report={fixture as unknown as Report} mode="owner" />);
  const nav = screen.getByRole("navigation", { name: t("report.toc") });
  const links = nav.querySelectorAll("a");
  expect(links.length).toBe(KEYS.length);
  for (const a of links) expect(document.getElementById(a.getAttribute("href")!.slice(1))).not.toBeNull();
  expect(document.querySelector(".rp-hero-num")!.textContent).toMatch(/\d/);
});

test("long lists are collapsed behind a show-all toggle", () => {
  const r: any = structuredClone(fixture);
  r.sections.awards = Array.from({ length: 9 }, (_, i) => ({ key: "chatterbox", winner: "user1", value: i }));
  render(<ReportView report={r} mode="owner" />);
  const awards = document.getElementById("sec-awards")!;
  expect(awards.querySelectorAll(".rp-award-card").length).toBe(6);
  fireEvent.click(awards.querySelector(".rp-more")!);
  expect(awards.querySelectorAll(".rp-award-card").length).toBe(9);
});

test("durations keep digits and units in separate nowrap parts", () => {
  render(<Duration seconds={12 * 3600 + 22 * 60} />);
  const parts = document.querySelectorAll(".rp-dur-part");
  expect(parts.length).toBe(2);
  expect(parts[0].textContent).toBe("12" + t("report.durationUnit.h"));
  expect(parts[1].textContent).toBe("22" + t("report.durationUnit.min"));
});
