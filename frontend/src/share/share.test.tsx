import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import i18n from "../i18n";
import SharePanel from "./SharePanel";
import PublicReport from "../pages/PublicReport";
import StoryCard from "./StoryCard";
import ReportView from "../report/ReportView";
import report from "../test/fixtures/report.json";
import type { Report } from "../report/types";
import type { Version } from "../api/hooks";

const t = i18n.t.bind(i18n);
const rep = report as unknown as Report;
beforeEach(async () => { await i18n.changeLanguage("ru"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function wrap(ui: React.ReactNode) {
  return <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{ui}</QueryClientProvider>;
}

const version: Version = {
  id: "v1", status: "done", stage: "", error_code: "", data: rep, share: null,
};

test("share panel sends aliases with hidden name as null", async () => {
  document.cookie = "csrftoken=tok";
  const fetchMock = vi.fn(async () =>
    new Response(JSON.stringify({ enabled: true, token: "tok-1", aliases: { user1: null, user2: "Она" } }), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  render(wrap(<SharePanel version={version} />));
  fireEvent.click(screen.getByRole("checkbox", { name: t("share.enabled") }));
  const hide = screen.getAllByRole("checkbox", { name: t("share.hideName") });
  fireEvent.click(hide[0]);
  fireEvent.change(screen.getByRole("textbox", { name: `${t("share.showAs")}: Айгуль` }), { target: { value: "Она" } });
  expect(screen.getByText(t("share.consent"))).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: t("share.save") }));
  await waitFor(() => expect(fetchMock).toHaveBeenCalled());
  const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
  expect(url).toBe("/api/versions/v1/share");
  expect(init.method).toBe("PUT");
  expect(JSON.parse(init.body as string)).toEqual({ enabled: true, aliases: { user1: null, user2: "Она" } });
  expect(await screen.findByDisplayValue(`${location.origin}/r/tok-1`)).toBeInTheDocument();
});

test("share panel prefills from stored share state", () => {
  const v = { ...version, share: { enabled: true, token: "abc", aliases: { user1: null, user2: "Она" } } };
  render(wrap(<SharePanel version={v} />));
  expect(screen.getByRole("checkbox", { name: t("share.enabled") })).toBeChecked();
  expect(screen.getByDisplayValue(`${location.origin}/r/abc`)).toBeInTheDocument();
  expect(screen.getByDisplayValue("Она")).toBeInTheDocument();
  expect(screen.getAllByRole("checkbox", { name: t("share.hideName") })[0]).toBeChecked();
});

function publicPage(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status })));
  const router = createMemoryRouter(
    [{ path: "/r/:token", element: <PublicReport /> }, { path: "/", element: <div>home</div> }],
    { initialEntries: ["/r/abc"] },
  );
  render(wrap(<RouterProvider router={router} />));
}

test("public page 404 shows link-disabled message", async () => {
  publicPage(404, { code: "not_found" });
  expect(await screen.findByText(t("share.link_disabled"))).toBeInTheDocument();
  expect(screen.getByRole("link", { name: t("share.cta") })).toHaveAttribute("href", "/");
});

test("public page has no share panel and no download buttons", async () => {
  publicPage(200, { data: rep });
  expect(await screen.findByRole("heading", { name: t("report.sections.overview.title") })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: t("share.title") })).toBeNull();
  expect(screen.queryByRole("button", { name: t("share.downloadSummary") })).toBeNull();
  expect(screen.getByRole("link", { name: t("share.cta") })).toHaveAttribute("href", "/");
});

test("owner and demo reports have summary and award download buttons; public has none", () => {
  const { unmount } = render(wrap(<RouterProvider router={createMemoryRouter([{ path: "/", element: <ReportView report={rep} mode="demo" /> }])} />));
  expect(screen.getByRole("button", { name: t("share.downloadSummary") })).toBeInTheDocument();
  expect(screen.getAllByRole("button", { name: t("share.downloadAward") }).length).toBeGreaterThan(0);
  unmount();
  render(<ReportView report={rep} mode="public" />);
  expect(screen.queryByRole("button", { name: t("share.downloadSummary") })).toBeNull();
});

test("story card is exactly 1080x1920 and shows the content", () => {
  const { container, rerender } = render(<StoryCard report={rep} kind="summary" />);
  const card = container.firstElementChild as HTMLElement;
  expect(card.style.width).toBe("1080px");
  expect(card.style.height).toBe("1920px");
  expect(screen.getByText("Chatprint")).toBeInTheDocument();
  expect(screen.getByText(t("report.stats.messages"))).toBeInTheDocument();
  rerender(<StoryCard report={rep} kind={{ award: "chatterbox" }} />);
  expect(screen.getByText(t("awards.chatterbox.title"))).toBeInTheDocument();
  expect(screen.getByText("Бакыт")).toBeInTheDocument();
});
