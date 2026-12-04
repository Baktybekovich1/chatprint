import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import ReportPage from "./ReportPage";
import i18n from "../i18n";

const t = i18n.t.bind(i18n);
beforeEach(async () => { await i18n.changeLanguage("ru"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function open(status: number, body: object) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
  const router = createMemoryRouter([{ path: "/reports/:versionId", element: <ReportPage /> }], { initialEntries: ["/reports/v1"] });
  render(<QueryClientProvider client={new QueryClient()}><RouterProvider router={router} /></QueryClientProvider>);
}

test("404 says the report was not found, not 'not ready'", async () => {
  open(404, { code: "not_found" });
  expect(await screen.findByText(t("report.notFound"))).toBeInTheDocument();
  expect(screen.queryByText(t("errors.not_ready"))).toBeNull();
});

test("failed version shows the error and an upload-another link", async () => {
  open(200, { id: "v1", status: "failed", stage: "", error_code: "empty_chat" });
  expect(await screen.findByText(t("errors.empty_chat"))).toBeInTheDocument();
  expect(screen.getByRole("link", { name: t("processing.another") })).toHaveAttribute("href", "/upload");
});

test("processing version links to the progress page", async () => {
  open(200, { id: "v1", status: "processing", stage: "parse", error_code: "" });
  expect(await screen.findByRole("link", { name: t("report.openProgress") })).toHaveAttribute("href", "/processing/v1");
});
