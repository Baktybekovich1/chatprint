import { fireEvent, render, screen, within } from "@testing-library/react";
import i18n from "../i18n";
import ReportView from "./ReportView";
import { Ranking } from "./ui";
import { visibleSections } from "./sectionIds";
import { topPairs } from "./sections/Interactions";
import type { Person } from "./people";
import type { Report } from "./types";
import group from "../test/fixtures/group-report.json";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

const person = (pid: string, index: number): Person => ({ pid, name: pid.toUpperCase(), color: "#000", text: "#000", index });

test("visibleSections swaps calls for interactions in a group", () => {
  const pair = visibleSections({ kind: "pair" });
  const grp = visibleSections({ kind: "group" });
  expect(pair).toContain("calls");
  expect(pair).not.toContain("interactions");
  expect(visibleSections({})).toEqual(pair); // old reports have no kind
  expect(grp).toContain("interactions");
  expect(grp).not.toContain("calls");
});

test("topPairs sorts directed pairs and ignores unknown people", () => {
  const people = [person("a", 0), person("b", 1), person("c", 2)];
  const pairs = topPairs({ a: { b: 2, c: 5, zz: 9 }, b: { a: 7 } }, people);
  expect(pairs.map((p) => `${p.from.pid}>${p.to.pid}:${p.n}`)).toEqual(["b>a:7", "a>c:5", "a>b:2"]);
});

test("Ranking orders values, puts missing last, collapses after five", () => {
  const people = Array.from({ length: 7 }, (_, i) => person(`p${i}`, i));
  render(<Ranking people={people} values={[3, null, 9, 1, 4, 2, 8]} />);
  const names = () => within(screen.getByRole("list")).getAllByRole("listitem").map((li) => li.textContent);
  expect(names()).toHaveLength(5);
  expect(names()[0]).toContain("P2");
  fireEvent.click(screen.getByRole("button"));
  expect(names()).toHaveLength(7);
  expect(names()[6]).toContain("P1");
});

test("Ranking ascending puts the smallest first", () => {
  const people = [person("a", 0), person("b", 1), person("c", 2)];
  render(<Ranking people={people} values={[30, 10, 20]} ascending />);
  expect(screen.getAllByRole("listitem")[0].textContent).toContain("B");
});

test("group report: chat name, members, interactions, no calls", () => {
  const r = group as unknown as Report;
  render(<ReportView report={r} mode="demo" />);
  expect(screen.getByRole("heading", { level: 1, name: r.meta.chat_name })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: t("report.sections.interactions.title") })).toBeInTheDocument();
  expect(screen.queryByRole("heading", { name: t("report.sections.calls.title") })).not.toBeInTheDocument();
  expect(screen.getAllByText(t("report.group.members")).length).toBeGreaterThan(0);
});

test("visibleSections hides meta.unavailable sections", () => {
  const ids = visibleSections({ unavailable: ["reactions", "calls"] });
  expect(ids).not.toContain("reactions");
  expect(ids).not.toContain("calls");
  expect(ids).toContain("media");
  expect(visibleSections({ kind: "group", unavailable: ["reactions"] })).not.toContain("reactions");
});
