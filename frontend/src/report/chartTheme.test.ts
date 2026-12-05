import { completeMonths, monthShort } from "./chartTheme";

test("drops a first/last month covered by fewer than 7 days", () => {
  const r = completeMonths(["2024-03", "2024-04", "2024-05"], { first_date: "2024-03-28", last_date: "2024-05-01" });
  expect(r.keys).toEqual(["2024-04"]);
});

test("keeps a mostly-covered edge month and flags it partial", () => {
  const r = completeMonths(["2024-03", "2024-04"], { first_date: "2024-03-10", last_date: "2024-04-30" });
  expect(r.keys).toEqual(["2024-03", "2024-04"]);
  expect([...r.partial]).toEqual(["2024-03"]);
});

test("short month label has no raw ISO fragment", () => {
  expect(monthShort("2024-03", "en")).toBe("Mar 24");
});
