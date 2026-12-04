import "@testing-library/jest-dom/vitest";
import { createElement } from "react";
import { vi } from "vitest";
import "../i18n";

// echarts needs a real canvas; render a marker div instead.
vi.mock("echarts-for-react", () => ({
  default: () => createElement("div", { "data-testid": "chart" }),
}));
