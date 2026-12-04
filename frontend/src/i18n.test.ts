import ru from "./locales/ru.json"; import en from "./locales/en.json"; import ky from "./locales/ky.json";
const keys = (o: any, p = ""): string[] => Object.entries(o).flatMap(([k, v]) =>
  typeof v === "object" ? keys(v, p + k + ".") : [p + k]).sort();
test("locales have identical keys", () => {
  expect(keys(en)).toEqual(keys(ru)); expect(keys(ky)).toEqual(keys(ru));
});
