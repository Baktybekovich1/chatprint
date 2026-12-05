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
  fireEvent.click(hide[rep.meta.participants.findIndex((p) => p.id === "user1")]);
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
  expect(screen.getAllByRole("checkbox", { name: t("share.hideName") })[rep.meta.participants.findIndex((p) => p.id === "user1")]).toBeChecked();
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

test("public page: any 4xx shows link-disabled message", async () => {
  publicPage(403, { code: "forbidden" });
  expect(await screen.findByText(t("share.link_disabled"))).toBeInTheDocument();
});

test("public page adds noindex meta while mounted", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ data: rep }), { status: 200 })));
  const router = createMemoryRouter([{ path: "/r/:token", element: <PublicReport /> }], { initialEntries: ["/r/abc"] });
  const { unmount } = render(wrap(<RouterProvider router={router} />));
  expect(document.querySelector('meta[name="robots"][content="noindex"]')).not.toBeNull();
  unmount();
  expect(document.querySelector('meta[name="robots"]')).toBeNull();
});

test("public page has no share panel and no download buttons", async () => {
  publicPage(200, { data: rep });
  expect(await screen.findByRole("heading", { name: t("report.sections.overview.title") })).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: t("share.title") })).toBeNull();
  expect(screen.queryByRole("button", { name: t("share.downloadSummary") })).toBeNull();
  for (const l of screen.getAllByRole("link", { name: t("share.cta") })) expect(l).toHaveAttribute("href", "/");
});

test("public page 404 has a heading and the CTA", async () => {
  publicPage(404, { code: "not_found" });
  expect(await screen.findByRole("heading", { level: 1, name: t("share.unavailableTitle") })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: t("share.cta") })).toHaveAttribute("href", "/");
});

test("collapsible share panel is closed by default and opens on click", () => {
  render(wrap(<SharePanel version={version} collapsible />));
  expect(screen.queryByRole("checkbox", { name: t("share.enabled") })).toBeNull();
  const toggle = screen.getByRole("button", { expanded: false });
  fireEvent.click(toggle);
  expect(screen.getByRole("checkbox", { name: t("share.enabled") })).toBeInTheDocument();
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
  expect(screen.getAllByText("Бакыт")[0]).toBeInTheDocument();
});

function errorFetch(status: number, code: string) {
  document.cookie = "csrftoken=tok";
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ code }), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

test.each([[400, "bad_alias"], [409, "not_ready"]])("share panel maps API error %i %s to its own message", async (status, code) => {
  errorFetch(status, code);
  render(wrap(<SharePanel version={version} />));
  fireEvent.click(screen.getByRole("button", { name: t("share.save") }));
  expect(await screen.findByRole("alert")).toHaveTextContent(t(`errors.${code}`));
});

test("share panel shows the generic error for unknown codes", async () => {
  errorFetch(500, "boom");
  render(wrap(<SharePanel version={version} />));
  fireEvent.click(screen.getByRole("button", { name: t("share.save") }));
  expect(await screen.findByRole("alert")).toHaveTextContent(t("errors.internal"));
});

test("whitespace-only or too long alias is invalid and blocks save", () => {
  const fetchMock = errorFetch(200, "x");
  render(wrap(<SharePanel version={{ ...version, share: { enabled: true, token: "abc", aliases: {} } }} />));
  const input = screen.getByRole("textbox", { name: `${t("share.showAs")}: Айгуль` });
  fireEvent.change(input, { target: { value: "   " } });
  expect(input).toHaveAttribute("aria-invalid", "true");
  expect(screen.getByText(t("share.aliasInvalid"))).toBeInTheDocument();
  expect(screen.getByRole("button", { name: t("share.save") })).toBeDisabled();
  fireEvent.change(input, { target: { value: "😀".repeat(41) } });
  expect(input).toHaveAttribute("aria-invalid", "true");
  fireEvent.change(input, { target: { value: "😀".repeat(40) } }); // 40 code points, 80 UTF-16 units
  expect(input).toHaveAttribute("aria-invalid", "false");
  expect(screen.getByRole("button", { name: t("share.save") })).toBeEnabled();
  expect(fetchMock).not.toHaveBeenCalled();
});

test("link is hidden while the stored share is disabled", () => {
  render(wrap(<SharePanel version={{ ...version, share: { enabled: false, token: "abc", aliases: {} } }} />));
  fireEvent.click(screen.getByRole("checkbox", { name: t("share.enabled") }));
  expect(screen.queryByDisplayValue(`${location.origin}/r/abc`)).toBeNull();
  expect(screen.getByText(t("share.tokenAfterSave"))).toBeInTheDocument();
});

test("story card renders a hidden participant as a numbered placeholder", () => {
  const hidden = JSON.parse(JSON.stringify(rep)) as Report;
  hidden.meta.participants[1].name = "#2";
  render(<StoryCard report={hidden} kind="summary" />);
  expect(screen.getByText(t("report.participant", { n: 2 }))).toBeInTheDocument();
  expect(document.querySelector("svg")!.outerHTML).not.toContain("var(--");
});

test("story cards: brand site, tie text, long names, highlight and unit", async () => {
  const edge = JSON.parse(JSON.stringify(rep)) as Report;
  edge.meta.participants[1].name = "Александра-Магдалина 😀😀😀 Длиннофамильная";
  edge.sections.awards = [{ key: "night_owl", winner: null, value: null }, { key: "speedrunner", winner: "user1", value: 45000 }];
  const { rerender } = render(<StoryCard report={edge} kind={{ award: "night_owl" }} />);
  expect(screen.getByText("chatprint.makalabox.com")).toBeInTheDocument();
  expect(screen.getByText(t("report.awards.tie"))).toBeInTheDocument();
  expect(screen.getByText(t("awards.night_owl.desc"))).toBeInTheDocument();
  rerender(<StoryCard report={edge} kind={{ award: "speedrunner" }} />);
  expect(screen.getByText(t("story.unit.speedrunner"))).toBeInTheDocument();
  expect(screen.getByText("12 ч 30 мин")).toBeInTheDocument();
  rerender(<StoryCard report={edge} kind="summary" />);
  expect(screen.getByText(t("story.highlight.word"))).toBeInTheDocument();
  expect(screen.getByText(/…$/)).toBeInTheDocument();
  edge.sections.contagious = [];
  rerender(<StoryCard report={edge} kind="summary" />);
  expect(screen.getByText(t("story.highlight.streak"))).toBeInTheDocument();
});
