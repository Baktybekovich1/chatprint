import i18n from "../i18n";
import { fmtDuration, fmtMonth, fmtNumber } from "./format";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

test("durations", () => {
  expect(fmtDuration(45, t)).toBe("45 с");
  expect(fmtDuration(180, t)).toBe("3 мин");
  expect(fmtDuration(7500, t)).toBe("2 ч 5 мин");
  expect(fmtDuration(null, t)).toBe("—");
  expect(fmtDuration(3570, t)).toBe("1 ч");
  expect(fmtDuration(3599, t)).toBe("1 ч");
  expect(fmtDuration(3540, t)).toBe("59 мин");
  expect(fmtDuration(86399, t)).toBe("1 д");
  expect(fmtDuration(391495, t)).toBe("4 д 12 ч");
});

test("numbers and months", () => {
  expect(fmtNumber(1234, "en")).toBe("1,234");
  expect(fmtMonth("2024-03", "en")).toBe("March 2024");
});
