import { act, cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { vi } from "vitest";
import Processing from "./Processing";
import i18n from "../i18n";

const ID = "7d9a1c52-1111-4222-8333-444455556666";
const ver = (o: object) => ({ id: ID, status: "pending", stage: "", error_code: "", ...o });

function setup(responses: object[]) {
  let i = 0;
  const fetchMock = vi.fn(async () => {
    const r = responses[Math.min(i++, responses.length - 1)];
    return new Response(JSON.stringify(r), { status: 200 });
  });
  vi.stubGlobal("fetch", fetchMock);
  const router = createMemoryRouter(
    [
      { path: "/processing/:id", element: <Processing /> },
      { path: "/reports/:id", element: <div>report page</div> },
      { path: "/upload", element: <div>upload page</div> },
    ],
    { initialEntries: [`/processing/${ID}`] },
  );
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, fetchMock };
}

beforeEach(async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  await i18n.changeLanguage("ru");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test("polls until done and redirects", async () => {
  const { router, fetchMock } = setup([
    ver({ status: "processing", stage: "parse" }),
    ver({ status: "processing", stage: "words" }),
    ver({ status: "done" }),
  ]);
  expect(await screen.findByTestId("stage-parse")).toBeInTheDocument();
  expect(await screen.findByTestId("stage-words")).toHaveAttribute("data-state", "pending");
  await act(() => vi.advanceTimersByTimeAsync(2100));
  expect(await screen.findByTestId("stage-words")).toHaveAttribute("data-state", "active");
  expect(screen.getByTestId("stage-parse")).toHaveAttribute("data-state", "done");
  await act(() => vi.advanceTimersByTimeAsync(2100));
  expect(await screen.findByText("report page")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe(`/reports/${ID}`);
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

test("shows translated export error", async () => {
  const { fetchMock } = setup([ver({ status: "failed", error_code: "full_account_export" })]);
  expect(await screen.findByText(i18n.t("errors.full_account_export"))).toBeInTheDocument();
  const calls = fetchMock.mock.calls.length;
  await act(() => vi.advanceTimersByTimeAsync(6100));
  expect(fetchMock).toHaveBeenCalledTimes(calls); // polling stopped
  expect(screen.getByRole("link", { name: "Загрузить другой файл" })).toHaveAttribute("href", "/upload");
});

test("unknown error code falls back to internal", async () => {
  setup([ver({ status: "failed", error_code: "weird" })]);
  expect(await screen.findByText(i18n.t("errors.internal"))).toBeInTheDocument();
});

test("queued job shows the first stage as active with a progress bar", async () => {
  setup([ver({ status: "pending" })]);
  const first = await screen.findByTestId("stage-parse");
  expect(first).toHaveAttribute("data-state", "active");
  expect(first).toHaveAttribute("aria-current", "step");
  expect(screen.getByRole("progressbar")).toBeInTheDocument();
});

test("failed state has a page heading", async () => {
  setup([ver({ status: "failed", error_code: "empty_chat" })]);
  await screen.findByText(i18n.t("errors.empty_chat"));
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(i18n.t("processing.failedTitle"));
});
