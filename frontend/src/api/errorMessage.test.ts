import i18n from "../i18n";
import { ApiError } from "./client";
import { errorMessage } from "./errorMessage";

const t = i18n.t.bind(i18n);
beforeEach(async () => { await i18n.changeLanguage("ru"); });

test("known code string maps to its message", () => {
  expect(errorMessage(t, i18n, "too_large")).toBe(t("errors.too_large"));
  expect(errorMessage(t, i18n, "bad_request")).toBe(t("errors.bad_request"));
  expect(t("errors.bad_request")).not.toBe("errors.bad_request");
});
test("ApiError uses its code", () => {
  expect(errorMessage(t, i18n, new ApiError(413, "too_large"))).toBe(t("errors.too_large"));
});
test("unknown code, plain Error and null fall back to internal", () => {
  expect(errorMessage(t, i18n, new ApiError(400, "zzz_unknown"))).toBe(t("errors.internal"));
  expect(errorMessage(t, i18n, new Error("boom"))).toBe(t("errors.internal"));
  expect(errorMessage(t, i18n, null)).toBe(t("errors.internal"));
  expect(errorMessage(t, i18n, "zzz_unknown")).toBe(t("errors.internal"));
});
test("works in every language", async () => {
  await i18n.changeLanguage("en");
  expect(errorMessage(t, i18n, "bad_request")).toBe(t("errors.bad_request"));
  expect(errorMessage(t, i18n, "bad_request")).not.toBe(t("errors.internal"));
});
