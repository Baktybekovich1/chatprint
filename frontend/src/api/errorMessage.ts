import type { i18n as I18n, TFunction } from "i18next";
import { ApiError } from "./client";

/**
 * Localized message for an API error code or a thrown error.
 * ApiError -> its code; a string is taken as the code; anything else -> errors.internal.
 * Unknown codes also fall back to errors.internal.
 */
export function errorMessage(t: TFunction, i18n: I18n, codeOrError: unknown): string {
  const code =
    typeof codeOrError === "string" ? codeOrError : codeOrError instanceof ApiError ? codeOrError.code : "internal";
  const key = `errors.${code}`;
  return i18n.exists(key) ? t(key) : t("errors.internal");
}
