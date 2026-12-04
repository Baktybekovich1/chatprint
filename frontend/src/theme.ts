const KEY = "theme";
export type Theme = "dark" | "light";

export function systemTheme(): Theme {
  return window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

export function currentTheme(): Theme {
  const stored = localStorage.getItem(KEY);
  return stored === "dark" || stored === "light" ? stored : systemTheme();
}

/** Apply a stored theme choice, if any; otherwise CSS follows prefers-color-scheme. */
export function applyStoredTheme(): void {
  const stored = localStorage.getItem(KEY);
  if (stored === "dark" || stored === "light") {
    document.documentElement.dataset.theme = stored;
  }
}

export function setTheme(theme: Theme): void {
  localStorage.setItem(KEY, theme);
  document.documentElement.dataset.theme = theme;
}
