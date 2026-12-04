import i18n from "../i18n";
import { fmtDuration, fmtMonth, fmtNumber } from "./format";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

test("durations", () => {
  expect(fmtDuration(45, t)).toBe("45 с");
  expect(fmtDuration(180, t)).toBe("3 мин");
  expect(fmtDuration(7500, t)).toBe("2 ч 5 мин");
  expect(fmtDuration(null, t)).toBe("—");
  expect(fmtDuration(391495, t)).toBe("4 д 12 ч");
});

test("numbers and months", () => {
  expect(fmtNumber(1234, "en")).toBe("1,234");
  expect(fmtMonth("2024-03", "en")).toBe("March 2024");
});
