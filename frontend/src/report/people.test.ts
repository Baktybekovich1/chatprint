import i18n from "../i18n";
import { peopleOf } from "./people";

const t = i18n.t.bind(i18n);
beforeAll(() => i18n.changeLanguage("ru"));

test("hidden and long names", () => {
  const r = {
    meta: {
      participants: [
        { id: "u1", name: "#1" },
        { id: "u2", name: "Очень-очень длинное имя пользователя 🦄" },
      ],
    },
  };
  const p = peopleOf(r as any, t);
  expect(p[0].name).toBe("Участник 1");
  expect(p[1].name.length).toBeLessThanOrEqual(25);
  expect(p[1].name.endsWith("…")).toBe(true);
  expect(p[0].color).not.toBe(p[1].color);
});
