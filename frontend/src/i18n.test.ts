import ru from "./locales/ru.json"; import en from "./locales/en.json"; import ky from "./locales/ky.json";
const keys = (o: any, p = ""): string[] => Object.entries(o).flatMap(([k, v]) =>
  typeof v === "object" ? keys(v, p + k + ".") : [p + k]).sort();
test("locales have identical keys", () => {
  expect(keys(en)).toEqual(keys(ru)); expect(keys(ky)).toEqual(keys(ru));
});

import i18n from "./i18n";
test("html lang and document.title follow the language", async () => {
  await i18n.changeLanguage("en");
  expect(document.documentElement.lang).toBe("en");
  expect(document.title).toBe(en.common.appTitle);
  await i18n.changeLanguage("ky");
  expect(document.documentElement.lang).toBe("ky");
  expect(document.title).toBe(ky.common.appTitle);
});
